import { Injectable, Logger } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { FileToUpload } from '@repo/backend/multipart';
import type {
  ClaimedFile,
  ClaimRequest,
  FileLink,
  PlaybackUrl,
} from '@repo/backend/uploads-contract';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { open, unlink } from 'node:fs/promises';
import type { Readable } from 'node:stream';
import {
  FileVisibility,
  type FileMetadata,
} from '../../generated/prisma/client';
import { S3Adapter } from './s3.adapter';
import {
  DEFAULT_VIDEO_URL_TTL_SECONDS,
  VIDEO_URL_TTL_SECONDS,
} from './storage.constants';
import { StorageRepository } from './storage.repository';
import type { FileOnDisk } from './storage.types';
import {
  detectFileType,
  extensionOf,
  FILE_TYPE_BYTES,
  type FileType,
} from './utils/file-type.util';

type NewFile = {
  id?: string;
  body: Buffer | Readable;
  type: FileType;
  name: string;
  size: number;
  visibility: FileVisibility;
  uploaded_by: string | null;
};

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly videoUrlTtl: number;

  constructor(
    private readonly repository: StorageRepository,
    private readonly s3: S3Adapter,
  ) {
    this.videoUrlTtl = Number(
      VIDEO_URL_TTL_SECONDS || DEFAULT_VIDEO_URL_TTL_SECONDS,
    );
    if (!Number.isInteger(this.videoUrlTtl) || this.videoUrlTtl <= 0) {
      throw new Error(
        'StorageService: VIDEO_URL_TTL_SECONDS must be a positive whole number',
      );
    }
  }

  async uploadImages(
    files: FileToUpload[],
    uploaderId: string,
  ): Promise<FileLink[]> {
    const images = files.map((file) => this.toImage(file));
    const saved = await Promise.all(
      images.map((image) => this.save({ ...image, uploaded_by: uploaderId })),
    );
    return saved.map(toFileLink);
  }

  async uploadAvatar(
    file: FileToUpload,
    uploaderId: string,
  ): Promise<FileLink> {
    const image = this.toImage(file);
    return toFileLink(await this.save({ ...image, uploaded_by: uploaderId }));
  }

  /**
   * For an image that arrived inside a request of the API. It has no uploader, so nobody else
   * can use it. A second call with the same id stores nothing.
   */
  async uploadForwardedImage(
    id: string,
    file: FileToUpload,
  ): Promise<FileLink> {
    const existing = await this.repository.findById(id);
    if (existing) return toFileLink(existing);

    const saved = await this.save({
      ...this.toImage(file),
      id,
      uploaded_by: null,
    });
    return toFileLink(saved);
  }

  /** Always removes the file from the disk. */
  async uploadVideo(
    file: FileOnDisk,
    uploaderId: string,
  ): Promise<FileMetadata> {
    let body: Readable | undefined;
    try {
      const type = detectFileType(await readHead(file.path));
      if (type !== 'video/mp4') {
        throw new AppException(ErrorCode.UNSUPPORTED_FILE_TYPE);
      }
      body = createReadStream(file.path);
      return await this.save({
        body,
        type,
        name: file.originalname,
        size: file.size,
        visibility: FileVisibility.private,
        uploaded_by: uploaderId,
      });
    } finally {
      // S3 may fail without reading to the end, which would leave the file open.
      body?.destroy();
      await unlink(file.path).catch((error: unknown) =>
        this.logger.error(`Could not remove ${file.path}`, error),
      );
    }
  }

  async getById(id: string, callerId: string): Promise<FileMetadata> {
    const file = await this.repository.findById(id);
    const visible =
      file?.visibility === FileVisibility.public ||
      file?.uploaded_by === callerId ||
      file?.claimed_by === callerId;
    if (!file || !visible) throw new AppException(ErrorCode.FILE_NOT_FOUND);
    return file;
  }

  /**
   * By id, a file that cannot be claimed is an error. By url it is left out: the caller says
   * which text holds an image that is not allowed.
   */
  async claim({
    user_id,
    purpose,
    type,
    at,
    ids = [],
    urls = [],
  }: ClaimRequest): Promise<ClaimedFile[]> {
    const found = await this.repository.findClaimable(ids, urls);
    const isOwn = (file: FileMetadata) =>
      !file.deleted_at &&
      (file.claimed_by === user_id || file.uploaded_by === user_id);

    const byId = ids.map((id) => {
      const file = found.find((row) => row.id === id);
      if (!file || !isOwn(file)) {
        throw new AppException(ErrorCode.FILE_NOT_FOUND);
      }
      if (!isOfType(file, type)) {
        throw new AppException(ErrorCode.UNSUPPORTED_FILE_TYPE);
      }
      return file;
    });
    const byUrl = found.filter(
      (file) =>
        file.url !== null &&
        urls.includes(file.url) &&
        isOwn(file) &&
        isOfType(file, type) &&
        (!file.linked_at ||
          (file.claimed_by === user_id && file.claimed_for === purpose) ||
          (purpose === 'course' && file.uploaded_by === user_id)),
    );

    const files = new Map([...byId, ...byUrl].map((file) => [file.id, file]));
    if (files.size === 0) return [];
    const claimed = await this.repository.claim([...files.keys()], {
      userId: user_id,
      purpose,
      at: new Date(at),
    });
    return claimed.map(({ id, fresh }) => ({
      id,
      fresh,
      url: files.get(id)?.url ?? null,
    }));
  }

  unclaim(ids: string[], userId: string, at: Date): Promise<void> {
    return this.repository.unclaim(ids, { userId, at });
  }

  link(ids: string[], at: Date): Promise<void> {
    return this.repository.link(ids, at);
  }

  release(ids: string[], at: Date): Promise<void> {
    return this.repository.release(ids, at);
  }

  async signPlaybackUrl(id: string): Promise<PlaybackUrl> {
    const file = await this.repository.findById(id);
    if (!file) throw new AppException(ErrorCode.FILE_NOT_FOUND);

    const expires_at = new Date(Date.now() + this.videoUrlTtl * 1000);
    const url = await this.s3.signUrl(file.key, this.videoUrlTtl);
    return { url, expires_at };
  }

  async softDeleteMany(ids: string[]): Promise<string[]> {
    const deleted = await this.repository.softDeleteMany(ids);
    return deleted.map(({ id }) => id);
  }

  private toImage({ buffer, originalname, size }: FileToUpload) {
    const type = detectFileType(buffer);
    if (!type?.startsWith('image/')) {
      throw new AppException(ErrorCode.UNSUPPORTED_FILE_TYPE);
    }
    return {
      body: buffer,
      type,
      name: originalname,
      size,
      visibility: FileVisibility.public,
    };
  }

  /**
   * All-or-nothing: if the metadata write fails after the object landed in S3, the
   * object is removed so no orphan is left behind.
   */
  private async save({ body, type, ...file }: NewFile): Promise<FileMetadata> {
    const key = this.generateKey(file.visibility, type);

    await this.s3.upload({ key, body, size: file.size, contentType: type });

    try {
      return await this.repository.create({
        ...file,
        linked_at: null,
        key,
        url:
          file.visibility === FileVisibility.public
            ? this.s3.getUrl(key)
            : null,
        mime_type: type,
        bucket: this.s3.getBucket(),
      });
    } catch (error) {
      await this.s3.delete(key).catch((cleanupError) => {
        this.logger.error(
          `Orphaned S3 object left behind at key ${key}`,
          cleanupError,
        );
      });
      throw error;
    }
  }

  /** `public/2026/08/<uuid>.png` */
  private generateKey(visibility: FileVisibility, type: FileType): string {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    return `${visibility}/${year}/${month}/${randomUUID()}${extensionOf(type)}`;
  }
}

function isOfType(
  { mime_type, visibility }: FileMetadata,
  type: 'image' | 'video',
): boolean {
  if (type === 'image') {
    return (
      visibility === FileVisibility.public && mime_type.startsWith('image/')
    );
  }
  return visibility === FileVisibility.private && mime_type === 'video/mp4';
}

function toFileLink({ id, url }: FileMetadata): FileLink {
  if (url === null) throw new Error(`File ${id} is private`);
  return { id, url };
}

async function readHead(path: string): Promise<Buffer> {
  const file = await open(path);
  try {
    const { buffer, bytesRead } = await file.read({
      buffer: Buffer.alloc(FILE_TYPE_BYTES),
    });
    return buffer.subarray(0, bytesRead);
  } finally {
    await file.close();
  }
}
