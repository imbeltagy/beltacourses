import { Test, TestingModule } from "@nestjs/testing";
import { StorageRepository } from "../../src/storage/storage.repository";
import {
  FileVisibility,
  type FileMetadata,
} from "../../generated/prisma/client";
import { DatabaseService } from "../../src/database/database.service";

const file = (overrides: Partial<FileMetadata> = {}): FileMetadata =>
  ({
    id: "file-id",
    key: "2026/08/abc.png",
    url: "https://my-bucket.s3.eu-central-1.amazonaws.com/2026/08/abc.png",
    name: "abc.png",
    size: 1024,
    mime_type: "image/png",
    bucket: "my-bucket",
    created_at: new Date("2026-08-01T00:00:00.000Z"),
    deleted_at: null,
    ...overrides,
  }) as FileMetadata;

describe("StorageRepository", () => {
  let repository: StorageRepository;
  let prisma: {
    client: {
      fileMetadata: {
        create: jest.Mock;
        findFirst: jest.Mock;
        findUnique: jest.Mock;
        findMany: jest.Mock;
        updateMany: jest.Mock;
        updateManyAndReturn: jest.Mock;
        deleteMany: jest.Mock;
      };
    };
  };

  beforeEach(async () => {
    prisma = {
      client: {
        fileMetadata: {
          create: jest.fn(),
          findFirst: jest.fn(),
          findUnique: jest.fn(),
          findMany: jest.fn(),
          updateMany: jest.fn(),
          updateManyAndReturn: jest.fn(),
          deleteMany: jest.fn(),
        },
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StorageRepository,
        { provide: DatabaseService, useValue: prisma },
      ],
    }).compile();

    repository = module.get(StorageRepository);
  });

  describe("create", () => {
    it("passes the snake_case payload straight through", async () => {
      const row = file();
      prisma.client.fileMetadata.create.mockResolvedValue(row);

      const data = {
        key: "2026/08/abc.png",
        url: "https://my-bucket.s3.eu-central-1.amazonaws.com/2026/08/abc.png",
        name: "abc.png",
        size: 1024,
        mime_type: "image/png",
        bucket: "my-bucket",
        visibility: FileVisibility.public,
        uploaded_by: "user-1",
        linked_at: null,
      };

      await expect(repository.create(data)).resolves.toBe(row);
      expect(prisma.client.fileMetadata.create).toHaveBeenCalledWith({ data });
    });
  });

  describe("findById", () => {
    it("filters out soft-deleted rows", async () => {
      prisma.client.fileMetadata.findFirst.mockResolvedValue(null);

      await repository.findById("file-id");

      expect(prisma.client.fileMetadata.findFirst).toHaveBeenCalledWith({
        where: { id: "file-id", deleted_at: null },
      });
    });

    it("returns null when nothing live matches", async () => {
      prisma.client.fileMetadata.findFirst.mockResolvedValue(null);

      await expect(repository.findById("file-id")).resolves.toBeNull();
    });
  });

  it.each([
    ["findByIds", "id"],
    ["findByUrls", "url"],
  ] as const)("%s leaves deleted files out", async (method, field) => {
    prisma.client.fileMetadata.findMany.mockResolvedValue([]);

    await repository[method](["a", "b"]);

    expect(prisma.client.fileMetadata.findMany).toHaveBeenCalledWith({
      where: { [field]: { in: ["a", "b"] }, deleted_at: null },
    });
  });

  it("link loses against a later release, and against itself", async () => {
    const at = new Date();

    await repository.link(["a"], at);

    expect(prisma.client.fileMetadata.updateMany).toHaveBeenCalledWith({
      where: {
        id: { in: ["a"] },
        purge_claimed_at: null,
        AND: [
          { OR: [{ linked_at: null }, { linked_at: { lt: at } }] },
          { OR: [{ deleted_at: null }, { deleted_at: { lt: at } }] },
        ],
      },
      data: { linked_at: at, deleted_at: null },
    });
  });

  it("release loses against a later link", async () => {
    const at = new Date();

    await repository.release(["a"], at);

    expect(prisma.client.fileMetadata.updateMany).toHaveBeenCalledWith({
      where: {
        id: { in: ["a"] },
        deleted_at: null,
        OR: [{ linked_at: null }, { linked_at: { lte: at } }],
      },
      data: { deleted_at: at },
    });
  });

  it("softDeleteUnlinked takes only old files that nothing uses", async () => {
    const uploadedBefore = new Date();

    await repository.softDeleteUnlinked(uploadedBefore);

    expect(prisma.client.fileMetadata.updateMany).toHaveBeenCalledWith({
      where: {
        linked_at: null,
        deleted_at: null,
        created_at: { lt: uploadedBefore },
      },
      data: { deleted_at: uploadedBefore },
    });
  });

  it("clearUploader takes the uploader of linked files only", async () => {
    await repository.clearUploader(["a"]);

    expect(prisma.client.fileMetadata.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["a"] }, linked_at: { not: null } },
      data: { uploaded_by: null },
    });
  });

  describe("softDeleteMany", () => {
    it("matches on the id list and the deleted_at guard together", async () => {
      prisma.client.fileMetadata.updateManyAndReturn.mockResolvedValue([]);

      await repository.softDeleteMany(["a", "b"]);

      expect(
        prisma.client.fileMetadata.updateManyAndReturn,
      ).toHaveBeenCalledWith({
        where: { id: { in: ["a", "b"] }, deleted_at: null },
        data: { deleted_at: expect.any(Date) as Date },
      });
    });

    it("returns only the rows that actually transitioned", async () => {
      const row = file({ id: "a" });
      prisma.client.fileMetadata.updateManyAndReturn.mockResolvedValue([row]);

      await expect(repository.softDeleteMany(["a", "b"])).resolves.toEqual([
        row,
      ]);
    });
  });

  describe("hardDelete", () => {
    it("removes the row, and accepts that another run did", async () => {
      prisma.client.fileMetadata.deleteMany.mockResolvedValue({ count: 0 });

      await repository.hardDelete("file-id");

      expect(prisma.client.fileMetadata.deleteMany).toHaveBeenCalledWith({
        where: { id: "file-id" },
      });
    });
  });

  it.each([
    [1, true],
    [0, false],
  ])("claimForPurge with %i row changed is %s", async (count, claimed) => {
    prisma.client.fileMetadata.updateMany.mockResolvedValue({ count });
    const before = new Date();

    await expect(repository.claimForPurge("a", before)).resolves.toBe(claimed);
    expect(prisma.client.fileMetadata.updateMany).toHaveBeenCalledWith({
      where: { id: "a", deleted_at: { lt: before } },
      data: { purge_claimed_at: expect.any(Date) as Date },
    });
  });

  describe("findSoftDeleted", () => {
    it("selects rows deleted before the time, oldest first, one page", async () => {
      prisma.client.fileMetadata.findMany.mockResolvedValue([]);
      const deletedBefore = new Date();

      await repository.findSoftDeleted({ deletedBefore, skip: 0, take: 100 });

      expect(prisma.client.fileMetadata.findMany).toHaveBeenCalledWith({
        where: { deleted_at: { lt: deletedBefore } },
        orderBy: [{ deleted_at: "asc" }, { id: "asc" }],
        take: 100,
        skip: 0,
      });
    });
  });
});
