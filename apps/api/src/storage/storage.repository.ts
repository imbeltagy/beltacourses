import { Injectable } from '@nestjs/common';
import { PrismaService } from '@repo/backend/prisma';
import { FileMetadata } from '@repo/db';

export type CreateFileData = Omit<
  FileMetadata,
  'id' | 'created_at' | 'deleted_at'
>;

@Injectable()
export class StorageRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: CreateFileData): Promise<FileMetadata> {
    return this.prisma.client.fileMetadata.create({ data });
  }

  findById(id: string): Promise<FileMetadata | null> {
    return this.prisma.client.fileMetadata.findFirst({
      where: { id, deleted_at: null },
    });
  }

  findByIdIncludingDeleted(id: string): Promise<FileMetadata | null> {
    return this.prisma.client.fileMetadata.findUnique({ where: { id } });
  }

  findByIds(ids: string[]): Promise<FileMetadata[]> {
    return this.prisma.client.fileMetadata.findMany({
      where: { id: { in: ids }, deleted_at: null },
    });
  }

  findByUrls(urls: string[]): Promise<FileMetadata[]> {
    return this.prisma.client.fileMetadata.findMany({
      where: { url: { in: urls }, deleted_at: null },
    });
  }

  /** `link` and `release` keep the latest of the two, in whatever order they arrive. */
  async link(ids: string[], at: Date): Promise<void> {
    await this.prisma.client.fileMetadata.updateMany({
      where: {
        id: { in: ids },
        AND: [
          { OR: [{ linked_at: null }, { linked_at: { lt: at } }] },
          { OR: [{ deleted_at: null }, { deleted_at: { lt: at } }] },
        ],
      },
      data: { linked_at: at, deleted_at: null },
    });
  }

  async release(ids: string[], at: Date): Promise<void> {
    await this.prisma.client.fileMetadata.updateMany({
      where: {
        id: { in: ids },
        deleted_at: null,
        OR: [{ linked_at: null }, { linked_at: { lte: at } }],
      },
      data: { deleted_at: at },
    });
  }

  async softDeleteUnlinked(uploadedBefore: Date): Promise<void> {
    await this.prisma.client.fileMetadata.updateMany({
      where: {
        linked_at: null,
        deleted_at: null,
        created_at: { lt: uploadedBefore },
      },
      data: { deleted_at: new Date() },
    });
  }

  softDeleteMany(ids: string[]): Promise<FileMetadata[]> {
    return this.prisma.client.fileMetadata.updateManyAndReturn({
      where: { id: { in: ids }, deleted_at: null },
      data: { deleted_at: new Date() },
    });
  }

  async hardDelete(id: string): Promise<void> {
    await this.prisma.client.fileMetadata.delete({ where: { id } });
  }

  findSoftDeleted({
    take,
    skip,
  }: {
    take: number;
    skip: number;
  }): Promise<FileMetadata[]> {
    return this.prisma.client.fileMetadata.findMany({
      where: { deleted_at: { not: null } },
      orderBy: { deleted_at: 'asc' },
      take,
      skip,
    });
  }
}
