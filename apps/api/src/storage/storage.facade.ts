import { Injectable } from '@nestjs/common';
import { StorageRepository } from './storage.repository';
import { StorageService } from './storage.service';
import type {
  FileLink,
  FileToUpload,
  PlaybackUrl,
  StoredFile,
} from './storage.types';

/** The only class other modules use. */
@Injectable()
export class StorageFacade {
  constructor(
    private readonly storage: StorageService,
    private readonly repository: StorageRepository,
  ) {}

  /**
   * For an image that arrives inside another request. It counts as used at once: `release`
   * it when it could not be saved after all.
   */
  uploadLinkedImage(file: FileToUpload): Promise<FileLink> {
    return this.storage.uploadLinkedImage(file);
  }

  /** Unknown and deleted ids are left out. */
  findByIds(ids: string[]): Promise<StoredFile[]> {
    return this.repository.findByIds(ids);
  }

  /** Unknown and deleted urls are left out. */
  findByUrls(urls: string[]): Promise<StoredFile[]> {
    return this.repository.findByUrls(urls);
  }

  release(ids: string[]): Promise<void> {
    return this.repository.release(ids, new Date());
  }

  /** Check that the caller may watch the video before calling it. */
  signPlaybackUrl(id: string): Promise<PlaybackUrl> {
    return this.storage.signPlaybackUrl(id);
  }
}
