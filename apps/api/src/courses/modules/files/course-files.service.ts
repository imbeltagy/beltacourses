import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { FileVisibility } from '@repo/db';
import { StorageFacade } from '../../../storage/storage.facade';
import type { FileLink, StoredFile } from '../../../storage/storage.types';
import type { ContentImages } from '../../types/courses.types';
import { extractImageUrls } from '../../utils/markdown-images.util';

/** Finds the files a caller wants to add. Everyone can add only their own uploads. */
@Injectable()
export class CourseFilesService {
  constructor(private readonly storage: StorageFacade) {}

  async findThumbnail(id: string, uploaderId: string): Promise<FileLink> {
    const image = toImageLink(await this.findUpload(id, uploaderId));
    if (!image) throw new AppException(ErrorCode.UNSUPPORTED_FILE_TYPE);
    return image;
  }

  async assertVideo(id: string, uploaderId: string): Promise<void> {
    const file = await this.findUpload(id, uploaderId);
    if (
      file.mime_type !== 'video/mp4' ||
      file.visibility !== FileVisibility.private
    ) {
      throw new AppException(ErrorCode.UNSUPPORTED_FILE_TYPE);
    }
  }

  /** Left out: the text does not change. `null`: it is cleared, so it has no images. */
  async readImages(
    markdown: string | null | undefined,
    uploaderId: string,
  ): Promise<ContentImages | undefined> {
    if (markdown === undefined) return undefined;
    const urls = extractImageUrls(markdown ?? '');
    if (urls.length === 0) return { urls, uploads: [] };

    const files = await this.storage.findByUrls(urls);
    return {
      urls,
      uploads: files
        .filter((file) => file.uploaded_by === uploaderId)
        .map(toImageLink)
        .filter((image) => image !== null),
    };
  }

  private async findUpload(
    id: string,
    uploaderId: string,
  ): Promise<StoredFile> {
    const [file] = await this.storage.findByIds([id]);
    if (file?.uploaded_by !== uploaderId) {
      throw new AppException(ErrorCode.FILE_NOT_FOUND);
    }
    return file;
  }
}

function toImageLink({ id, url, mime_type }: StoredFile): FileLink | null {
  return url && mime_type.startsWith('image/') ? { id, url } : null;
}
