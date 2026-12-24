import { Injectable } from '@nestjs/common';
import {
  FileStatus,
  type FileMetadata,
  type Prisma,
} from '../../generated/prisma/client';
import { DatabaseService } from '../database/database.service';
import {
  type FileWithUpload,
  type OpenUpload,
  UPLOAD_INCLUDE,
} from './multipart-uploads.types';
import type { S3Part } from './s3.adapter';
import { OPEN_UPLOADS_MAX, UPLOAD_IDLE_MS } from './storage.constants';

export type NewUpload = {
  file: Pick<FileMetadata, 'name' | 'size' | 'key' | 'bucket' | 'mime_type'> & {
    uploaded_by: string;
  };
  s3_upload_id: string;
  part_size: number;
};

/** An upload that can still go on: not idle for too long, and nobody is removing it. */
const alive = () => ({
  aborting_at: null,
  last_activity_at: { gt: new Date(Date.now() - UPLOAD_IDLE_MS) },
});

@Injectable()
export class MultipartUploadsRepository {
  constructor(private readonly database: DatabaseService) {}

  /** `null` when the user has too many open uploads. Takes one start of a user at a time. */
  create({ file, ...upload }: NewUpload): Promise<FileMetadata | null> {
    return this.database.client.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`uploads:${file.uploaded_by}`}))`;
      const open = await tx.multiPartUpload.count({
        where: { ...alive(), file: { uploaded_by: file.uploaded_by } },
      });
      if (open >= OPEN_UPLOADS_MAX) return null;

      return tx.fileMetadata.create({
        data: {
          ...file,
          visibility: 'private',
          status: FileStatus.uploading,
          multipart_upload: { create: upload },
        },
      });
    });
  }

  /** A file the user is uploading or uploaded, used or not. */
  findOfUser(id: string, userId: string): Promise<FileWithUpload | null> {
    return this.database.client.fileMetadata.findFirst({
      where: {
        id,
        deleted_at: null,
        visibility: 'private',
        OR: [{ uploaded_by: userId }, { claimed_by: userId }],
      },
      include: UPLOAD_INCLUDE,
    });
  }

  /** False when the upload cannot go on. After it, the clean-up leaves the upload alone. */
  async touch(id: string): Promise<boolean> {
    const { count } = await this.database.client.multiPartUpload.updateMany({
      where: { file_id: id, ...alive() },
      data: { last_activity_at: new Date() },
    });
    return count === 1;
  }

  /** A part that was sent again replaces the one before. */
  async saveParts(id: string, parts: S3Part[]): Promise<void> {
    await this.database.client.$transaction(
      parts.map(({ part_number, etag }) =>
        this.database.client.uploadedPart.upsert({
          where: { file_id_part_number: { file_id: id, part_number } },
          create: { file_id: id, part_number, etag },
          update: { etag },
        }),
      ),
    );
  }

  /** `null` when somebody finished or removed the upload first. */
  markReady(id: string): Promise<FileMetadata | null> {
    return this.database.client.$transaction(async (tx) => {
      const { count } = await tx.multiPartUpload.deleteMany({
        where: { file_id: id, aborting_at: null },
      });
      if (count === 0) return null;

      return tx.fileMetadata.update({
        where: { id },
        // An unused file is kept for some days: count them from now.
        data: { status: FileStatus.ready, created_at: new Date() },
      });
    });
  }

  /**
   * From then on nobody can add to the upload or finish it. False when it is finished or
   * removed already, so its object must stay.
   */
  async markAborting(id: string): Promise<boolean> {
    const { count } = await this.database.client.multiPartUpload.updateMany({
      where: { file_id: id },
      data: { aborting_at: new Date() },
    });
    return count === 1;
  }

  /** Takes every idle upload, also one whose removal stopped halfway. */
  async takeIdle(idleSince: Date): Promise<OpenUpload[]> {
    const where: Prisma.MultiPartUploadWhereInput = {
      last_activity_at: { lte: idleSince },
    };
    const taken =
      await this.database.client.multiPartUpload.updateManyAndReturn({
        where,
        data: { aborting_at: new Date() },
        select: { file_id: true },
      });
    const files = await this.database.client.fileMetadata.findMany({
      where: { id: { in: taken.map(({ file_id }) => file_id) } },
      include: UPLOAD_INCLUDE,
    });
    return files.filter(
      (file): file is OpenUpload => file.multipart_upload !== null,
    );
  }

  /** Never removes a file that is ready. */
  async remove(id: string): Promise<void> {
    await this.database.client.fileMetadata.deleteMany({
      where: { id, status: FileStatus.uploading },
    });
  }
}
