import { randomBytes } from "node:crypto";
import { createWriteStream } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pipeline } from "node:stream";
import type { StorageEngine } from "multer";

/**
 * Multer's own disk storage only `pipe`s: an aborted upload leaves its file open, so the
 * disk space and the descriptor are not freed until the process ends.
 */
export const tempFileStorage: StorageEngine = {
  _handleFile(_req, file, done) {
    const path = join(tmpdir(), randomBytes(16).toString("hex"));
    // Multer removes a file of a failed request by this path.
    file.path = path;
    const target = createWriteStream(path);

    pipeline(file.stream, target, (error) => {
      if (!error) return done(null, { path, size: target.bytesWritten });
      // Both streams are closed by now, so nothing can write the file again.
      rm(path, { force: true }).then(
        () => done(error),
        () => done(error),
      );
    });
  },

  _removeFile(_req, file, done) {
    rm(file.path, { force: true }).then(() => done(null), done);
  },
};
