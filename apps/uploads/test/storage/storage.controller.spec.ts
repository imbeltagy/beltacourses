import { getOptionsToken, getStorageToken } from "@nestjs/throttler";
import { ErrorCode } from "@repo/backend/errors";
import { Test, TestingModule } from "@nestjs/testing";
import { StorageService } from "../../src/storage/storage.service";
import type { RequestUser } from "../../src/auth/auth.types";
import { StorageController } from "../../src/storage/storage.controller";
import { errorWith } from "../helpers/error-with";
import { fileRow } from "../helpers/rows";

const user = { id: "user-1" } as RequestUser;

const multerFile = (name: string): Express.Multer.File =>
  ({
    buffer: Buffer.from(name),
    originalname: name,
    mimetype: "image/png",
    size: 1024,
  }) as Express.Multer.File;

describe("StorageController", () => {
  let controller: StorageController;
  let storageService: {
    uploadImages: jest.Mock;
    uploadAvatar: jest.Mock;
    getById: jest.Mock;
    softDeleteMany: jest.Mock;
    uploadVideo: jest.Mock;
  };

  beforeEach(async () => {
    storageService = {
      uploadImages: jest.fn(),
      uploadAvatar: jest.fn(),
      getById: jest.fn(),
      softDeleteMany: jest.fn(),
      uploadVideo: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [StorageController],
      providers: [
        { provide: StorageService, useValue: storageService },
        { provide: getOptionsToken(), useValue: [] },
        { provide: getStorageToken(), useValue: {} },
      ],
    }).compile();

    controller = module.get(StorageController);
  });

  it("uploads the images as the caller", async () => {
    const uploaded = [{ id: "a", url: "url-a" }];
    storageService.uploadImages.mockResolvedValue(uploaded);
    const files = [multerFile("a.png")];

    await expect(controller.upload(user, files)).resolves.toEqual(uploaded);
    expect(storageService.uploadImages).toHaveBeenCalledWith(files, "user-1");
  });

  it("uploads one avatar as the caller", async () => {
    storageService.uploadAvatar.mockResolvedValue({ id: "a", url: "url-a" });
    const file = multerFile("a.png");

    await expect(controller.uploadAvatar(user, file)).resolves.toEqual({
      id: "a",
      url: "url-a",
    });
    expect(storageService.uploadAvatar).toHaveBeenCalledWith(file, "user-1");
  });

  it("uploads the video as the caller", async () => {
    storageService.uploadVideo.mockResolvedValue(fileRow({ name: "a.mp4" }));
    const video = multerFile("a.mp4");

    await expect(controller.uploadVideo(user, video)).resolves.toMatchObject({
      id: "file-1",
      name: "a.mp4",
    });
    expect(storageService.uploadVideo).toHaveBeenCalledWith(video, "user-1");
  });

  it("refuses a video request without a file", async () => {
    await expect(controller.uploadVideo(user)).rejects.toThrow(
      errorWith(ErrorCode.VALIDATION_FAILED),
    );
  });

  it("reads the metadata as the caller", async () => {
    storageService.getById.mockResolvedValue(fileRow());

    await expect(controller.getById(user, "file-1")).resolves.toMatchObject({
      id: "file-1",
    });
    expect(storageService.getById).toHaveBeenCalledWith("file-1", "user-1");
  });

  describe("softDelete", () => {
    it("passes dto.ids to softDeleteMany and wraps the result", async () => {
      storageService.softDeleteMany.mockResolvedValue(["a"]);

      await expect(controller.softDelete({ ids: ["a", "b"] })).resolves.toEqual(
        { deleted: ["a"] },
      );
      expect(storageService.softDeleteMany).toHaveBeenCalledWith(["a", "b"]);
    });

    it("reports an empty list rather than failing when nothing transitioned", async () => {
      storageService.softDeleteMany.mockResolvedValue([]);

      await expect(
        controller.softDelete({ ids: ["unknown"] }),
      ).resolves.toEqual({ deleted: [] });
    });
  });

  describe("HTTP surface", () => {
    it("exposes no hard-delete route", () => {
      const handlers = Object.getOwnPropertyNames(StorageController.prototype);

      expect(handlers).toEqual(
        expect.not.arrayContaining(["hardDelete", "delete", "destroy"]),
      );
      expect(handlers.sort()).toEqual(
        [
          "constructor",
          "getById",
          "softDelete",
          "upload",
          "uploadAvatar",
          "uploadVideo",
        ].sort(),
      );
    });
  });
});
