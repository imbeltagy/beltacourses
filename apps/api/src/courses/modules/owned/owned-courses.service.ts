import { Injectable } from '@nestjs/common';
import type { Paginated } from '@repo/backend/pagination';
import type { ListLearnerCoursesQueryDto } from '../../dto/request/list-learner-courses.dto';
import type { OwnedCourseRow } from '../../types/learning.types';
import { toCourseCard } from '../../utils/course-card.util';
import { CourseNamesService } from '../course/course-names.service';
import { ProgressService } from '../progress/progress.service';
import { OwnedCoursesRepository } from './owned-courses.repository';

@Injectable()
export class OwnedCoursesService {
  constructor(
    private readonly ownedRepository: OwnedCoursesRepository,
    private readonly names: CourseNamesService,
    private readonly progress: ProgressService,
  ) {}

  isOwned(userId: string, courseId: string): Promise<boolean> {
    return this.ownedRepository.isOwned(userId, courseId);
  }

  /** "My courses", each with where the caller is in it. */
  async list(
    userId: string,
    query: ListLearnerCoursesQueryDto,
  ): Promise<Paginated<OwnedCourseRow>> {
    const { items, total } = await this.ownedRepository.findMany(userId, query);
    const namesOf = await this.names.loadFor(items);
    const progressIn = await this.progress.findMany(
      userId,
      items.map((course) => course.id),
    );
    return {
      data: items.map((course) => {
        const { percent, next_lecture } = progressIn(course.id);
        return {
          ...toCourseCard(course),
          ...namesOf(course),
          progress_percent: percent,
          next_lecture,
        };
      }),
      meta: { total, page: query.page, limit: query.limit },
    };
  }
}
