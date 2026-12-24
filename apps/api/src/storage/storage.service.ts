import { Injectable, Logger } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { FileVisibility, type FileMetadata } from '@repo/db';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { open, unlink } from 'node:fs/promises';
import type { Readable } from 'node:stream';
import { S3Adapter } from './s3.adapter';
import {
  DEFAULT_VIDEO_URL_TTL_SECONDS,
  VIDEO_URL_TTL_SECONDS,
} from './storage.constants';
import { StorageRepository } from './storage.repository';
import type {
  FileLink,
  FileOnDisk,
  FileToUpload,
  PlaybackUrl,
} from './storage.types';
import {
  detectFileType,
  extensionOf,
  FILE_TYPE_BYTES,
  type FileType,
} from './utils/file-type.util';

type NewFile = {
  body: Buffer | Readable;
  type: FileType;
  name: string;
  size: number;
  visibility: FileVisibility;
  uploaded_by: string | null;
  linked_at: Date | null;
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

  /** Waits to be linked: the cleanup removes an image that nothing used in time. */
  async uploadImages(
    files: FileToUpload[],
    uploaderId: string,
  ): Promise<FileLink[]> {
    const images = files.map((file) => this.toImage(file));
    const saved = await Promise.all(
      images.map((image) =>
        this.save({ ...image, uploaded_by: uploaderId, linked_at: null }),
      ),
    );
    return saved.map(toFileLink);
  }

  /** Without an uploader, so nobody can use the image a second time. */
  async uploadLinkedImage(file: FileToUpload): Promise<FileLink> {
    const saved = await this.save({
      ...this.toImage(file),
      uploaded_by: null,
      linked_at: new Date(),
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
        linked_at: null,
      });
    } finally {
      // S3 may fail without reading to the end, which would leave the file open.
      body?.destroy();
      await unlink(file.path).catch((error: unknown) =>
        this.logger.error(`Could not remove ${file.path}`, error),
      );
    }
  }

  /** A private file exists only for its uploader. */
  async getById(id: string, callerId: string): Promise<FileMetadata> {
    const file = await this.repository.findById(id);
    const visible =
      file?.visibility === FileVisibility.public ||
      file?.uploaded_by === callerId;
    if (!file || !visible) throw new AppException(ErrorCode.FILE_NOT_FOUND);
    return file;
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

  // Delete metadata and delete S3 object
  async hardDelete(id: string): Promise<void> {
    const file = await this.repository.findByIdIncludingDeleted(id);
    if (!file) throw new AppException(ErrorCode.FILE_NOT_FOUND);

    await this.s3.delete(file.key);
    await this.repository.hardDelete(id);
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
