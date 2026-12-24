import { Injectable, Logger } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { FileToUpload } from '@repo/backend/multipart';
import type {
  ClaimPurpose,
  ClaimRequest,
  FileLink,
  PlaybackUrl,
} from '@repo/backend/uploads-contract';
import { randomUUID } from 'node:crypto';
import { UploadsAdapter } from './uploads.adapter';

export type FileOwner = { userId: string; purpose: ClaimPurpose };

/** The files one save takes. Claim before the write, so that no file is used twice. */
export type FileClaims = {
  /** For an image that arrived inside the request. Save a `files.linked` event with it. */
  upload(file: FileToUpload): Promise<FileLink>;
  /** An image the user uploaded that nothing else uses. */
  image(owner: FileOwner, id: string): Promise<FileLink>;
  video(owner: FileOwner, id: string): Promise<void>;
  /** Those of `urls` that are such images. The others are left out. */
  imagesByUrl(owner: FileOwner, urls: string[]): Promise<FileLink[]>;
};

/** The only class other modules use. Files are kept by the upload service. */
@Injectable()
export class StorageFacade {
  private readonly logger = new Logger(StorageFacade.name);

  constructor(private readonly uploads: UploadsAdapter) {}

  /** Runs a save that uses files. When it fails, what it took is released. */
  async saving<T>(save: (claims: FileClaims) => Promise<T>): Promise<T> {
    const at = new Date();
    const taken: string[] = [];
    try {
      return await save(this.claimsAt(at, taken));
    } catch (error) {
      await this.discard(taken, at);
      throw error;
    }
  }

  /** Check that the caller may watch the video before calling it. */
  signPlaybackUrl(id: string): Promise<PlaybackUrl> {
    return this.uploads.signPlaybackUrl(id);
  }

  private claimsAt(at: Date, taken: string[]): FileClaims {
    const claim = async (
      { userId, purpose }: FileOwner,
      type: ClaimRequest['type'],
      files: Pick<ClaimRequest, 'ids' | 'urls'>,
    ) => {
      const claimed = await this.uploads.claim({
        user_id: userId,
        purpose,
        type,
        at,
        ...files,
      });
      // One claimed by an earlier try may be in use.
      taken.push(...claimed.filter(({ fresh }) => fresh).map(({ id }) => id));
      return claimed;
    };

    return {
      upload: (file) => {
        // Known before the call, so that one that times out is released too.
        const id = randomUUID();
        taken.push(id);
        return this.uploads.uploadImage(id, file);
      },
      image: async (owner, id) => {
        const [file] = await claim(owner, 'image', { ids: [id] });
        return toFileLink(file);
      },
      video: async (owner, id) => {
        await claim(owner, 'video', { ids: [id] });
      },
      imagesByUrl: async (owner, urls) => {
        const files = await claim(owner, 'image', { urls });
        return files.map(toFileLink);
      },
    };
  }

  /** Never throws: an unlinked file runs out by itself. */
  private async discard(ids: string[], at: Date): Promise<void> {
    if (ids.length === 0) return;
    try {
      await this.uploads.release(ids, at);
    } catch (error) {
      this.logger.warn(`Could not release ${ids.join()}: ${String(error)}`);
    }
  }
}

function toFileLink(file?: { id: string; url: string | null }): FileLink {
  if (!file?.url) throw new AppException(ErrorCode.FILE_NOT_FOUND);
  return { id: file.id, url: file.url };
}
