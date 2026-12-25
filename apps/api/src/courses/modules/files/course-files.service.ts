import { Injectable } from '@nestjs/common';
import type { FileClaims } from '../../../storage/storage.facade';
import type { ContentImages } from '../../types/courses.types';
import { extractImageUrls } from '../../utils/markdown-images.util';
import { CourseFilesRepository } from './course-files.repository';

@Injectable()
export class CourseFilesService {
  constructor(private readonly repository: CourseFilesRepository) {}

  /**
   * Claims the images of a text that the course does not hold yet. Left out: the text does not
   * change. `null`: it is cleared, so it has no images.
   */
  async readImages(
    markdown: string | null | undefined,
    { claims, userId, courseId }: ImagesOf,
  ): Promise<ContentImages | undefined> {
    if (markdown === undefined) return undefined;
    const urls = extractImageUrls(markdown ?? '');
    if (urls.length === 0) return { urls, uploads: [] };

    const held = courseId ? await this.repository.findUrls(courseId) : [];
    const added = urls.filter((url) => !held.includes(url));
    const uploads =
      added.length > 0
        ? await claims.imagesByUrl({ userId, purpose: 'course' }, added)
        : [];
    return { urls, uploads };
  }
}

type ImagesOf = {
  claims: FileClaims;
  userId: string;
  /** Left out for a new course. */
  courseId?: string;
};
