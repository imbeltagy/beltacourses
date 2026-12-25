import { Injectable } from '@nestjs/common';
import {
  FileStatus,
  type FileMetadata,
  type Prisma,
} from '../../generated/prisma/client';
import { DatabaseService } from '../database/database.service';
import {
  type FileWithUpload,
  UPLOAD_INCLUDE,
  type UploadToRemove,
} from './multipart-uploads.types';
import type { S3Part } from './s3.adapter';
import {
  OPEN_UPLOADS_MAX,
  REPLACEABLE_IDLE_MS,
  UPLOAD_IDLE_MS,
} from './storage.constants';

type Database = Pick<Prisma.TransactionClient, 'multiPartUpload'>;

const REMOVAL_SELECT = {
  file_id: true,
  s3_upload_id: true,
  file: { select: { key: true } },
} satisfies Prisma.MultiPartUploadSelect;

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

  /**
   * `null` when the user has too many open uploads. When one of those is idle for long, it gives
   * way: it is marked as being removed, and the caller removes it. Takes one start of a user at
   * a time.
   */
  create({
    file,
    ...upload
  }: NewUpload): Promise<{ id: string; replaced?: UploadToRemove } | null> {
    return this.database.client.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`uploads:${file.uploaded_by}`}))`;
      const open = await tx.multiPartUpload.count({
        where: { ...alive(), file: { uploaded_by: file.uploaded_by } },
      });
      let replaced: UploadToRemove | undefined;
      if (open >= OPEN_UPLOADS_MAX) {
        replaced = await takeLongestIdle(tx, file.uploaded_by);
        if (!replaced) return null;
      }

      const { id } = await tx.fileMetadata.create({
        data: {
          ...file,
          visibility: 'private',
          status: FileStatus.uploading,
          multipart_upload: { create: upload },
        },
      });
      return { id, replaced };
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
  touch(id: string): Promise<boolean> {
    return touch(this.database.client, id);
  }

  /**
   * False when the upload cannot go on. A part that was sent again replaces the one before.
   * `touch` locks the upload, so nobody finishes or removes it in between.
   */
  saveParts(id: string, parts: S3Part[]): Promise<boolean> {
    return this.database.client.$transaction(async (tx) => {
      if (!(await touch(tx, id))) return false;

      const numbers = parts.map(({ part_number }) => part_number);
      await tx.uploadedPart.deleteMany({
        where: { file_id: id, part_number: { in: numbers } },
      });
      await tx.uploadedPart.createMany({
        data: parts.map((part) => ({ ...part, file_id: id })),
      });
      return true;
    });
  }

  async forgetParts(id: string): Promise<void> {
    await this.database.client.uploadedPart.deleteMany({
      where: { file_id: id },
    });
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

  /** A page of the idle uploads, also those whose removal stopped halfway. */
  async findIdle({
    idleSince,
    after,
    take,
  }: {
    idleSince: Date;
    after?: string;
    take: number;
  }): Promise<UploadToRemove[]> {
    const uploads = await this.database.client.multiPartUpload.findMany({
      where: { last_activity_at: { lte: idleSince }, file_id: { gt: after } },
      orderBy: { file_id: 'asc' },
      take,
      select: REMOVAL_SELECT,
    });
    return uploads.map(toRemoval);
  }

  /** False when somebody went on with the upload, finished it or removed it. */
  takeIdle(id: string, idleSince: Date): Promise<boolean> {
    return takeIdle(this.database.client, id, idleSince);
  }

  /** Never removes a file that is ready. */
  async remove(id: string): Promise<void> {
    await this.database.client.fileMetadata.deleteMany({
      where: { id, status: FileStatus.uploading },
    });
  }
}

async function touch(db: Database, id: string): Promise<boolean> {
  const { count } = await db.multiPartUpload.updateMany({
    where: { file_id: id, ...alive() },
    data: { last_activity_at: new Date() },
  });
  return count === 1;
}

async function takeIdle(
  db: Database,
  id: string,
  idleSince: Date,
): Promise<boolean> {
  const { count } = await db.multiPartUpload.updateMany({
    where: { file_id: id, last_activity_at: { lte: idleSince } },
    data: { aborting_at: new Date() },
  });
  return count === 1;
}

async function takeLongestIdle(
  db: Database,
  userId: string,
): Promise<UploadToRemove | undefined> {
  const idleSince = new Date(Date.now() - REPLACEABLE_IDLE_MS);
  const upload = await db.multiPartUpload.findFirst({
    where: {
      AND: [alive(), { last_activity_at: { lte: idleSince } }],
      file: { uploaded_by: userId },
    },
    orderBy: { last_activity_at: 'asc' },
    select: REMOVAL_SELECT,
  });
  if (!upload || !(await takeIdle(db, upload.file_id, idleSince))) {
    return undefined;
  }
  return toRemoval(upload);
}

function toRemoval({
  file_id,
  s3_upload_id,
  file,
}: Prisma.MultiPartUploadGetPayload<{
  select: typeof REMOVAL_SELECT;
}>): UploadToRemove {
  return { id: file_id, key: file.key, uploadId: s3_upload_id };
}
