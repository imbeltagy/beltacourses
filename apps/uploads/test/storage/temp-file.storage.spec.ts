import { access, readFile, rm } from "node:fs/promises";
import { PassThrough } from "node:stream";
import type { Request } from "express";
import { tempFileStorage } from "../../src/storage/temp-file.storage";

const request = {} as Request;

const handle = (stream: PassThrough) => {
  const file = { stream } as unknown as Express.Multer.File;
  const done = new Promise<{ error: unknown; info?: Partial<typeof file> }>(
    (resolve) => {
      tempFileStorage._handleFile(request, file, (error, info) =>
        resolve({ error, info }),
      );
    },
  );
  return { file, done };
};

describe("tempFileStorage", () => {
  it("writes the upload to a temporary file", async () => {
    const stream = new PassThrough();
    const { file, done } = handle(stream);
    stream.end("content");

    const { info } = await done;

    expect(info).toEqual({ path: file.path, size: 7 });
    await expect(readFile(file.path, "utf8")).resolves.toBe("content");
    await rm(file.path);
  });

  it("closes and removes the file when the upload is cut", async () => {
    const stream = new PassThrough();
    const { file, done } = handle(stream);
    stream.write("half");
    stream.destroy(new Error("Request aborted"));

    const { error } = await done;

    expect(error).toEqual(new Error("Request aborted"));
    await expect(access(file.path)).rejects.toThrow("ENOENT");
  });

  it("removes a file of a failed request, also when it is gone", async () => {
    const file = { path: "/tmp/not-there" } as Express.Multer.File;

    await expect(
      new Promise((resolve) =>
        tempFileStorage._removeFile(request, file, resolve),
      ),
    ).resolves.toBeNull();
  });
});
