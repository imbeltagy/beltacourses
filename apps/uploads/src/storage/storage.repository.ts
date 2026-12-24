import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { ClaimPurpose } from '@repo/backend/uploads-contract';
import { FileStatus, type FileMetadata } from '../../generated/prisma/client';
import { DatabaseService } from '../database/database.service';

export type CreateFileData = Omit<
  FileMetadata,
  | 'id'
  | 'status'
  | 'created_at'
  | 'deleted_at'
  | 'purge_claimed_at'
  | 'claimed_by'
  | 'claimed_for'
> & { id?: string };

export type Claim = { userId: string; purpose: ClaimPurpose; at: Date };

@Injectable()
export class StorageRepository {
  constructor(private readonly database: DatabaseService) {}

  create(data: CreateFileData): Promise<FileMetadata> {
    return this.database.client.fileMetadata.create({ data });
  }

  findById(id: string): Promise<FileMetadata | null> {
    return this.database.client.fileMetadata.findFirst({
      where: { id, status: FileStatus.ready, deleted_at: null },
    });
  }

  /** By id or url, the released ones too. A file the clean-up took is gone. */
  findClaimable(ids: string[], urls: string[]): Promise<FileMetadata[]> {
    return this.database.client.fileMetadata.findMany({
      where: {
        status: FileStatus.ready,
        purge_claimed_at: null,
        OR: [{ id: { in: ids } }, { url: { in: urls } }],
      },
    });
  }

  /**
   * All or none: each file is taken in one statement that applies only while it is unused, or
   * was taken by the same user for the same purpose. Says which were unused until now.
   */
  claim(
    ids: string[],
    { userId, purpose, at }: Claim,
  ): Promise<{ id: string; fresh: boolean }[]> {
    const data = {
      uploaded_by: null,
      claimed_by: userId,
      claimed_for: purpose,
      linked_at: at,
    };
    // The same order everywhere, so two claims never wait for each other.
    const ordered = [...ids].sort();
    return this.database.client.$transaction(async (tx) => {
      const claimed: { id: string; fresh: boolean }[] = [];
      for (const id of ordered) {
        const unused = await tx.fileMetadata.updateMany({
          where: {
            id,
            uploaded_by: userId,
            linked_at: null,
            deleted_at: null,
            purge_claimed_at: null,
          },
          data,
        });
        if (unused.count === 1) {
          claimed.push({ id, fresh: true });
          continue;
        }
        const again = await tx.fileMetadata.updateMany({
          where: {
            id,
            deleted_at: null,
            purge_claimed_at: null,
            OR: [
              { claimed_by: userId, claimed_for: purpose },
              // Course files from before claims kept their uploader.
              ...(purpose === 'course'
                ? [{ uploaded_by: userId, linked_at: { not: null } }]
                : []),
            ],
          },
          data,
        });
        if (again.count === 0) {
          throw new AppException(ErrorCode.FILE_ALREADY_USED);
        }
        claimed.push({ id, fresh: false });
      }
      return claimed;
    });
  }

  /** `link` and `release` keep the latest of the two, in whatever order they arrive. */
  async link(ids: string[], at: Date): Promise<void> {
    await this.database.client.fileMetadata.updateMany({
      where: {
        id: { in: ids },
        purge_claimed_at: null,
        AND: [
          { OR: [{ linked_at: null }, { linked_at: { lt: at } }] },
          { OR: [{ deleted_at: null }, { deleted_at: { lt: at } }] },
        ],
      },
      data: { linked_at: at, deleted_at: null },
    });
  }

  async release(ids: string[], at: Date): Promise<void> {
    await this.database.client.fileMetadata.updateMany({
      where: {
        id: { in: ids },
        deleted_at: null,
        OR: [{ linked_at: null }, { linked_at: { lte: at } }],
      },
      data: { deleted_at: at },
    });
  }

  /** Gives back what the claim made at `at` took. A later claim or link keeps the file. */
  async unclaim(ids: string[], { userId, at }: Omit<Claim, 'purpose'>) {
    await this.database.client.fileMetadata.updateMany({
      where: { id: { in: ids }, claimed_by: userId, linked_at: at },
      data: {
        uploaded_by: userId,
        claimed_by: null,
        claimed_for: null,
        linked_at: null,
      },
    });
  }

  async softDeleteUnlinked(uploadedBefore: Date): Promise<void> {
    await this.database.client.fileMetadata.updateMany({
      where: {
        status: FileStatus.ready,
        linked_at: null,
        deleted_at: null,
        created_at: { lt: uploadedBefore },
      },
      // Dated when the file ran out of time, so that any save after that brings it back.
      data: { deleted_at: uploadedBefore },
    });
  }

  softDeleteMany(ids: string[]): Promise<FileMetadata[]> {
    return this.database.client.fileMetadata.updateManyAndReturn({
      where: {
        id: { in: ids },
        status: FileStatus.ready,
        deleted_at: null,
      },
      data: { deleted_at: new Date() },
    });
  }

  findSoftDeleted({
    deletedBefore,
    take,
    skip,
  }: {
    deletedBefore: Date;
    take: number;
    skip: number;
  }): Promise<FileMetadata[]> {
    return this.database.client.fileMetadata.findMany({
      where: { deleted_at: { lt: deletedBefore } },
      orderBy: [{ deleted_at: 'asc' }, { id: 'asc' }],
      take,
      skip,
    });
  }

  /** False when a link brought the file back. A claimed file can be claimed again. */
  async claimForPurge(id: string, deletedBefore: Date): Promise<boolean> {
    const { count } = await this.database.client.fileMetadata.updateMany({
      where: { id, deleted_at: { lt: deletedBefore } },
      data: { purge_claimed_at: new Date() },
    });
    return count === 1;
  }

  async hardDelete(id: string): Promise<void> {
    await this.database.client.fileMetadata.deleteMany({ where: { id } });
  }
}
