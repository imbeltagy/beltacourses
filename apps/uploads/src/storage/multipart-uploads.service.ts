import { Injectable, Logger } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { FileStatus, type FileMetadata } from '../../generated/prisma/client';
import { MultipartUploadsRepository } from './multipart-uploads.repository';
import type {
  FileWithUpload,
  OpenUpload,
  PartUrl,
  UploadToRemove,
} from './multipart-uploads.types';
import { type MultipartUploadRef, S3Adapter, type S3Part } from './s3.adapter';
import {
  IDLE_UPLOADS_PAGE_SIZE,
  PART_URL_TTL_SECONDS,
  UPLOAD_IDLE_MS,
  UPLOAD_PART_BYTES,
  VIDEO_MAX_BYTES,
} from './storage.constants';
import { detectFileType, FILE_TYPE_BYTES } from './utils/file-type.util';
import { generateKey } from './utils/object-key.util';

const VIDEO_TYPE = 'video/mp4';

@Injectable()
export class MultipartUploadsService {
  private readonly logger = new Logger(MultipartUploadsService.name);

  constructor(
    private readonly repository: MultipartUploadsRepository,
    private readonly s3: S3Adapter,
  ) {}

  async start(
    { name, size }: { name: string; size: number },
    userId: string,
  ): Promise<{ id: string; part_size: number }> {
    if (size > VIDEO_MAX_BYTES) {
      throw new AppException(ErrorCode.PAYLOAD_TOO_LARGE);
    }

    const key = generateKey('private', VIDEO_TYPE);
    const uploadId = await this.s3.startMultipartUpload(key, VIDEO_TYPE);
    try {
      const created = await this.repository.create({
        file: {
          name,
          size: BigInt(size),
          key,
          bucket: this.s3.getBucket(),
          mime_type: VIDEO_TYPE,
          uploaded_by: userId,
        },
        s3_upload_id: uploadId,
        part_size: UPLOAD_PART_BYTES,
      });
      if (!created) throw new AppException(ErrorCode.UPLOAD_LIMIT_REACHED);

      if (created.replaced) await this.tryErase(created.replaced);
      return { id: created.id, part_size: UPLOAD_PART_BYTES };
    } catch (error) {
      await this.s3
        .abortMultipartUpload({ key, uploadId })
        .catch((cleanupError: unknown) =>
          this.logger.error(
            `Unfinished S3 upload left behind at key ${key}`,
            cleanupError,
          ),
        );
      throw error;
    }
  }

  /** The upload with the parts that arrived, or the finished file. */
  async get(id: string, userId: string): Promise<FileWithUpload> {
    const file = await this.repository.findOfUser(id, userId);
    if (!file || (file.status !== FileStatus.ready && !isAlive(file))) {
      throw new AppException(ErrorCode.UPLOAD_NOT_FOUND);
    }
    return file;
  }

  async signParts(
    id: string,
    partNumbers: number[],
    userId: string,
  ): Promise<PartUrl[]> {
    const upload = await this.getOpen(id, userId);
    assertPartsOf(upload, partNumbers);
    if (!(await this.repository.touch(id))) {
      throw new AppException(ErrorCode.UPLOAD_NOT_FOUND);
    }

    return Promise.all(
      partNumbers.map(async (part_number) => ({
        part_number,
        url: await this.s3.signPartUrl(
          s3RefOf(upload),
          { part_number, size: partSizeOf(upload, part_number) },
          PART_URL_TTL_SECONDS,
        ),
      })),
    );
  }

  async recordParts(
    id: string,
    parts: S3Part[],
    userId: string,
  ): Promise<void> {
    const upload = await this.getOpen(id, userId);
    assertPartsOf(
      upload,
      parts.map(({ part_number }) => part_number),
    );
    if (!(await this.repository.saveParts(id, parts))) {
      throw new AppException(ErrorCode.UPLOAD_NOT_FOUND);
    }
  }

  /** Can be repeated, also at the same time: every call answers with the same file. */
  async complete(id: string, userId: string): Promise<FileMetadata> {
    const file = await this.repository.findOfUser(id, userId);
    if (file?.status === FileStatus.ready) return file;

    const upload = asOpen(file);
    if (!(await this.repository.touch(id))) {
      const finished = await this.findFinished(id, userId);
      if (finished) return finished;
      throw new AppException(ErrorCode.UPLOAD_NOT_FOUND);
    }
    const { parts } = upload.multipart_upload;
    if (parts.length !== partCountOf(upload)) {
      throw new AppException(ErrorCode.UPLOAD_INCOMPLETE);
    }

    const result = await this.s3.completeMultipartUpload(
      s3RefOf(upload),
      parts,
    );
    if (result === 'invalid_parts') {
      // S3 does not say which one is wrong. Kept, they would fail every time.
      await this.repository.forgetParts(id);
      throw new AppException(ErrorCode.UPLOAD_INCOMPLETE);
    }
    await this.verifyObject(upload);

    const ready = await this.repository.markReady(id);
    if (ready) return ready;

    const finished = await this.findFinished(id, userId);
    if (finished) return finished;
    // Aborted while S3 was putting the parts together.
    await this.s3.delete(upload.key);
    throw new AppException(ErrorCode.UPLOAD_NOT_FOUND);
  }

  async abort(id: string, userId: string): Promise<void> {
    await this.discard(await this.getOpen(id, userId));
  }

  /** What fails stays marked, and the next run tries it again. */
  async discardIdle(): Promise<{ removed: number; failed: number }> {
    const idleSince = new Date(Date.now() - UPLOAD_IDLE_MS);
    let removed = 0;
    let failed = 0;
    let after: string | undefined;

    for (;;) {
      const page = await this.repository.findIdle({
        idleSince,
        after,
        take: IDLE_UPLOADS_PAGE_SIZE,
      });
      if (page.length === 0) break;

      let failedInPage = 0;
      for (const upload of page) {
        if (!(await this.repository.takeIdle(upload.id, idleSince))) continue;
        if (await this.tryErase(upload)) removed += 1;
        else failedInPage += 1;
      }

      failed += failedInPage;
      // Stops a run in which nothing works instead of going through the whole backlog.
      if (failedInPage === page.length) break;
      after = page.at(-1)?.id;
    }
    return { removed, failed };
  }

  private async getOpen(id: string, userId: string): Promise<OpenUpload> {
    return asOpen(await this.repository.findOfUser(id, userId));
  }

  /** For a call that lost to another one, which may have finished the upload. */
  private async findFinished(
    id: string,
    userId: string,
  ): Promise<FileMetadata | null> {
    const file = await this.repository.findOfUser(id, userId);
    return file?.status === FileStatus.ready ? file : null;
  }

  /** What the browser said about the file is checked against what arrived. */
  private async verifyObject(upload: OpenUpload): Promise<void> {
    const object = await this.s3.inspect(upload.key, FILE_TYPE_BYTES);
    if (!object) throw new AppException(ErrorCode.UPLOAD_NOT_FOUND);
    if (object.size !== Number(upload.size)) {
      await this.discard(upload);
      throw new AppException(ErrorCode.UPLOAD_SIZE_MISMATCH);
    }
    if (detectFileType(object.head) !== VIDEO_TYPE) {
      await this.discard(upload);
      throw new AppException(ErrorCode.UNSUPPORTED_FILE_TYPE);
    }
  }

  private async discard(upload: OpenUpload): Promise<void> {
    if (!(await this.repository.markAborting(upload.id))) return;
    await this.erase({ id: upload.id, ...s3RefOf(upload) });
  }

  /** False when it failed: the upload stays marked, and the clean-up tries it again. */
  private async tryErase(upload: UploadToRemove): Promise<boolean> {
    try {
      await this.erase(upload);
      return true;
    } catch (error) {
      this.logger.error(`Failed to discard upload ${upload.id}`, error);
      return false;
    }
  }

  /** The rows go last, so that a crash on the way leaves something to clean up. */
  private async erase({ id, key, uploadId }: UploadToRemove): Promise<void> {
    await this.s3.abortMultipartUpload({ key, uploadId });
    await this.s3.delete(key);
    await this.repository.remove(id);
  }
}

function asOpen(file: FileWithUpload | null): OpenUpload {
  if (!file?.multipart_upload) {
    throw new AppException(ErrorCode.UPLOAD_NOT_FOUND);
  }
  return { ...file, multipart_upload: file.multipart_upload };
}

function isAlive({ multipart_upload: upload }: FileWithUpload): boolean {
  return (
    !!upload &&
    !upload.aborting_at &&
    upload.last_activity_at.getTime() > Date.now() - UPLOAD_IDLE_MS
  );
}

function s3RefOf({ key, multipart_upload }: OpenUpload): MultipartUploadRef {
  return { key, uploadId: multipart_upload.s3_upload_id };
}

function partCountOf({ size, multipart_upload }: OpenUpload): number {
  return Math.ceil(Number(size) / multipart_upload.part_size);
}

/** Every part has the same size, except the last one. */
function partSizeOf(upload: OpenUpload, partNumber: number): number {
  const { part_size } = upload.multipart_upload;
  return Math.min(
    part_size,
    Number(upload.size) - (partNumber - 1) * part_size,
  );
}

function assertPartsOf(upload: OpenUpload, partNumbers: number[]): void {
  const last = partCountOf(upload);
  if (partNumbers.some((partNumber) => partNumber > last)) {
    throw new AppException(
      ErrorCode.VALIDATION_FAILED,
      `This upload has ${last} part(s)`,
    );
  }
}
