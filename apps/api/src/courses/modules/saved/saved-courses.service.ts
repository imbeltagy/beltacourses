import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { Paginated } from '@repo/backend/pagination';
import type { ListLearnerCoursesQueryDto } from '../../dto/request/list-learner-courses.dto';
import type { PublicCourse } from '../../types/catalogue.types';
import { toCourseCard } from '../../utils/course-card.util';
import { CourseNamesService } from '../course/course-names.service';
import { SavedCoursesRepository } from './saved-courses.repository';

@Injectable()
export class SavedCoursesService {
  constructor(
    private readonly savedRepository: SavedCoursesRepository,
    private readonly names: CourseNamesService,
  ) {}

  /** Saving twice changes nothing. */
  async add(userId: string, courseId: string): Promise<void> {
    if (!(await this.savedRepository.isPublished(courseId))) {
      throw new AppException(ErrorCode.COURSE_NOT_FOUND);
    }
    await this.savedRepository.add(userId, courseId);
  }

  remove(userId: string, courseId: string): Promise<void> {
    return this.savedRepository.remove(userId, courseId);
  }

  isSaved(userId: string, courseId: string): Promise<boolean> {
    return this.savedRepository.isSaved(userId, courseId);
  }

  findIds(userId: string): Promise<string[]> {
    return this.savedRepository.findIds(userId);
  }

  async list(
    userId: string,
    query: ListLearnerCoursesQueryDto,
  ): Promise<Paginated<PublicCourse>> {
    const { items, total } = await this.savedRepository.findMany(userId, query);
    const namesOf = await this.names.loadFor(items);
    return {
      data: items.map((course) => ({
        ...toCourseCard(course),
        ...namesOf(course),
      })),
      meta: { total, page: query.page, limit: query.limit },
    };
  }
}
