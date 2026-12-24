import { Injectable } from "@nestjs/common";
import type { FileMetadata } from "../../generated/prisma/client";
import { DatabaseService } from "../database/database.service";

export type CreateFileData = Omit<
  FileMetadata,
  "id" | "created_at" | "deleted_at" | "purge_claimed_at"
> & { id?: string };

@Injectable()
export class StorageRepository {
  constructor(private readonly database: DatabaseService) {}

  create(data: CreateFileData): Promise<FileMetadata> {
    return this.database.client.fileMetadata.create({ data });
  }

  findById(id: string): Promise<FileMetadata | null> {
    return this.database.client.fileMetadata.findFirst({
      where: { id, deleted_at: null },
    });
  }

  findByIds(ids: string[]): Promise<FileMetadata[]> {
    return this.database.client.fileMetadata.findMany({
      where: { id: { in: ids }, deleted_at: null },
    });
  }

  findByUrls(urls: string[]): Promise<FileMetadata[]> {
    return this.database.client.fileMetadata.findMany({
      where: { url: { in: urls }, deleted_at: null },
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

  async clearUploader(ids: string[]): Promise<void> {
    await this.database.client.fileMetadata.updateMany({
      where: { id: { in: ids }, linked_at: { not: null } },
      data: { uploaded_by: null },
    });
  }

  async softDeleteUnlinked(uploadedBefore: Date): Promise<void> {
    await this.database.client.fileMetadata.updateMany({
      where: {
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
      where: { id: { in: ids }, deleted_at: null },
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
      orderBy: [{ deleted_at: "asc" }, { id: "asc" }],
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
