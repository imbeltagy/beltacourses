import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { AcademiesFacade } from '../academies/academies.facade';
import type { CourseSummary } from '../iam/access/access.types';
import { coursePolicy } from '../iam/access/course.policy';
import { PERMISSIONS } from '../iam/constants/permissions.constants';
import { CoursesRepository } from './modules/course/courses.repository';
import { OwnedCoursesService } from './modules/owned/owned-courses.service';
import { ProgressService } from './modules/progress/progress.service';
import { SavedCoursesService } from './modules/saved/saved-courses.service';
import type { CourseViewer, SaleFacts } from './types/learning.types';

/** The only class other modules use. The controllers here inject the services. */
@Injectable()
export class CoursesFacade {
  constructor(
    private readonly courses: CoursesRepository,
    private readonly owned: OwnedCoursesService,
    private readonly saved: SavedCoursesService,
    private readonly progress: ProgressService,
    private readonly academies: AcademiesFacade,
  ) {}

  async findViewer(courseId: string, userId: string): Promise<CourseViewer> {
    const course = await this.find(courseId);
    const owned = await this.owned.isOwned(userId, courseId);
    return {
      owned,
      saved: await this.saved.isSaved(userId, courseId),
      can_watch: owned || (await this.writesOrRuns(course, userId)),
    };
  }

  async findSaleFacts(courseId: string, userId: string): Promise<SaleFacts> {
    const course = await this.find(courseId);
    return {
      title: course.title,
      status: course.status,
      price_cents: course.price_cents,
      author_id: course.author_id,
      academy_id: course.academy_id,
      can_watch:
        (await this.owned.isOwned(userId, courseId)) ||
        (await this.writesOrRuns(course, userId)),
    };
  }

  /** Waits for a change of the course that is being saved, then answers from it. */
  isPublished(courseId: string): Promise<boolean> {
    return this.courses.isPublished(courseId);
  }

  async findProgressPercent(userId: string, courseId: string): Promise<number> {
    return (await this.progress.findOne(userId, courseId)).percent;
  }

  private async find(id: string): Promise<CourseSummary> {
    const course = await this.courses.findSummary(id);
    if (!course) throw new AppException(ErrorCode.COURSE_NOT_FOUND);
    return course;
  }

  /** Whether the caller may watch it without having bought it. */
  private async writesOrRuns(
    course: CourseSummary,
    userId: string,
  ): Promise<boolean> {
    const [member] = course.academy_id
      ? await this.academies.findRoles(userId, [course.academy_id])
      : [];
    return coursePolicy({
      course,
      is_author: course.author_id === userId,
      role: member?.role ?? null,
      is_preview: false,
      is_owned: false,
      is_locked: false,
    }).includes(PERMISSIONS.COURSES_READ_CONTENT);
  }
}
