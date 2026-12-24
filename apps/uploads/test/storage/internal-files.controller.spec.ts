import { ErrorCode } from "@repo/backend/errors";
import { AUTH_OPTIONS_KEY } from "../../src/auth/auth.decorator";
import { InternalFilesController } from "../../src/storage/internal-files.controller";
import type { StorageService } from "../../src/storage/storage.service";
import { errorWith } from "../helpers/error-with";
import { fileRow } from "../helpers/rows";

describe("InternalFilesController", () => {
  const storage = {
    uploadForwardedImage: jest.fn(),
    find: jest.fn(),
    link: jest.fn(),
    release: jest.fn(),
    signPlaybackUrl: jest.fn(),
  };
  const controller = new InternalFilesController(
    storage as unknown as StorageService,
  );
  const at = "2026-08-01T00:00:00.000Z";

  it("is for the API only", () => {
    expect(
      Reflect.getMetadata(AUTH_OPTIONS_KEY, InternalFilesController),
    ).toEqual({ caller: "api" });
  });

  it("stores a forwarded image under the name it was sent with", async () => {
    storage.uploadForwardedImage.mockResolvedValue({ id: "id-1", url: "u" });
    const file = { buffer: Buffer.from("x"), size: 1 } as Express.Multer.File;

    await expect(
      controller.uploadImage({ id: "id-1", name: "a.png" }, file),
    ).resolves.toEqual({ id: "id-1", url: "u" });
    expect(storage.uploadForwardedImage).toHaveBeenCalledWith("id-1", {
      buffer: file.buffer,
      size: 1,
      originalname: "a.png",
    });
  });

  it("refuses a request without a file", async () => {
    await expect(
      controller.uploadImage({ id: "id-1", name: "a.png" }),
    ).rejects.toThrow(errorWith(ErrorCode.VALIDATION_FAILED));
  });

  it("gives only what a caller may know about a file", async () => {
    storage.find.mockResolvedValue([fileRow({ uploaded_by: "user-1" })]);

    const [found] = await controller.find({ ids: ["file-1"] });

    expect({ ...found }).toEqual({
      id: "file-1",
      url: "https://cdn/x.png",
      visibility: "public",
      mime_type: "image/png",
      uploaded_by: "user-1",
      linked_at: expect.any(Date) as Date,
    });
  });

  it("passes on when a link and a release happened", async () => {
    await controller.link({ ids: ["a"], at, sole_use: true });
    await controller.release({ ids: ["b"], at });

    expect(storage.link).toHaveBeenCalledWith(["a"], new Date(at), true);
    expect(storage.release).toHaveBeenCalledWith(["b"], new Date(at));
  });
});
