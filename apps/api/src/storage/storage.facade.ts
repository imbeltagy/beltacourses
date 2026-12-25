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

  /** Runs a save that uses files. When it fails, what it took is given back. */
  async saving<T>(save: (claims: FileClaims) => Promise<T>): Promise<T> {
    const at = new Date();
    const taken: Taken = { uploads: [], claims: new Map() };
    try {
      return await save(this.claimsAt(at, taken));
    } catch (error) {
      await this.giveBack(taken, at);
      throw error;
    }
  }

  /** Check that the caller may watch the video before calling it. */
  signPlaybackUrl(id: string): Promise<PlaybackUrl> {
    return this.uploads.signPlaybackUrl(id);
  }

  private claimsAt(at: Date, taken: Taken): FileClaims {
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
      const fresh = claimed.filter((file) => file.fresh).map(({ id }) => id);
      taken.claims.set(userId, [...(taken.claims.get(userId) ?? []), ...fresh]);
      return claimed;
    };

    return {
      upload: (file) => {
        // Known before the call, so that one that times out is released too.
        const id = randomUUID();
        taken.uploads.push(id);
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

  /** Never throws: what stays is one unused file for each id. */
  private async giveBack({ uploads, claims }: Taken, at: Date): Promise<void> {
    const attempt = async (ids: string[], call: () => Promise<void>) => {
      if (ids.length === 0) return;
      try {
        await call();
      } catch (error) {
        this.logger.warn(`Could not give back ${ids.join()}: ${String(error)}`);
      }
    };
    await attempt(uploads, () => this.uploads.release(uploads, at));
    for (const [userId, ids] of claims) {
      await attempt(ids, () => this.uploads.unclaim(ids, userId, at));
    }
  }
}

/** What a save took: images it uploaded, and each user's claimed files. */
type Taken = { uploads: string[]; claims: Map<string, string[]> };

function toFileLink(file?: { id: string; url: string | null }): FileLink {
  if (!file?.url) throw new AppException(ErrorCode.FILE_NOT_FOUND);
  return { id: file.id, url: file.url };
}
