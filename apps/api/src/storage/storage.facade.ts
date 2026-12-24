import { Injectable, Logger } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { FileToUpload } from '@repo/backend/multipart';
import type {
  FileLink,
  PlaybackUrl,
  StoredFile,
} from '@repo/backend/uploads-contract';
import { randomUUID } from 'node:crypto';
import { UploadsAdapter } from './uploads.adapter';

/** The only class other modules use. Files are kept by the upload service. */
@Injectable()
export class StorageFacade {
  private readonly logger = new Logger(StorageFacade.name);

  constructor(private readonly uploads: UploadsAdapter) {}

  /**
   * For an image that arrives inside another request. It is removed unless a
   * `files.linked` event follows, and `discard` removes it at once.
   */
  uploadImage(file: FileToUpload): Promise<FileLink> {
    return this.uploads.uploadImage(randomUUID(), file);
  }

  /** Never throws: an unlinked file runs out by itself. */
  async discard(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    try {
      await this.uploads.release(ids, new Date());
    } catch (error) {
      this.logger.warn(`Left ${ids.join()} to run out: ${String(error)}`);
    }
  }

  /**
   * An image `uploaderId` uploaded and nothing uses yet. For an avatar or a logo: link it
   * with `sole_use`.
   */
  async findNewImage(id: string, uploaderId: string): Promise<FileLink> {
    const [file] = await this.findByIds([id]);
    if (file?.uploaded_by !== uploaderId) {
      throw new AppException(ErrorCode.FILE_NOT_FOUND);
    }
    if (!file.url || !file.mime_type.startsWith('image/')) {
      throw new AppException(ErrorCode.UNSUPPORTED_FILE_TYPE);
    }
    if (file.linked_at) throw new AppException(ErrorCode.FILE_ALREADY_USED);
    return { id: file.id, url: file.url };
  }

  /** Unknown and deleted ids are left out. */
  findByIds(ids: string[]): Promise<StoredFile[]> {
    return this.uploads.find({ ids });
  }

  /** Unknown and deleted urls are left out. */
  findByUrls(urls: string[]): Promise<StoredFile[]> {
    return this.uploads.find({ urls });
  }

  /** Check that the caller may watch the video before calling it. */
  signPlaybackUrl(id: string): Promise<PlaybackUrl> {
    return this.uploads.signPlaybackUrl(id);
  }
}
