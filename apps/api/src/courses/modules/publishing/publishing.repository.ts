import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { CoursesPrismaService } from '../../prisma/courses-prisma.service';
import { CourseStatus } from '../../prisma/generated/client';
import { lockCourse } from '../../utils/lock-course.util';
import {
  missingRequirements,
  type LectureState,
} from '../../utils/publish-requirements.util';
import { findLectureState } from './lecture-state.queries';

@Injectable()
export class PublishingRepository {
  constructor(private readonly prisma: CoursesPrismaService) {}

  findLectureState(courseId: string): Promise<LectureState> {
    return this.prisma.client.$transaction((tx) =>
      findLectureState(tx, courseId),
    );
  }

  /** Publishes a draft that meets every requirement. */
  publish(id: string, lacks_profit_share: boolean): Promise<void> {
    return this.prisma.client.$transaction(async (tx) => {
      const { status, price_cents } = await lockCourse(tx, id);
      assertStatus(status, CourseStatus.draft);

      const missing = missingRequirements({
        price_cents,
        lectures: await findLectureState(tx, id),
        lacks_profit_share,
      });
      if (missing.length > 0) {
        throw new AppException(
          ErrorCode.COURSE_NOT_PUBLISHABLE,
          `Missing: ${missing.join(', ')}`,
        );
      }

      await tx.course.update({
        where: { id },
        data: { status: CourseStatus.published, published_at: new Date() },
      });
    });
  }

  /** `hasSales` is asked with the course locked (design doc 13). */
  unpublish(id: string, hasSales: () => Promise<boolean>): Promise<void> {
    return this.prisma.client.$transaction(async (tx) => {
      const { status } = await lockCourse(tx, id);
      assertStatus(status, CourseStatus.published);
      if (await hasSales()) {
        throw new AppException(ErrorCode.COURSE_HAS_PURCHASES);
      }
      await tx.course.update({
        where: { id },
        data: { status: CourseStatus.draft, published_at: null },
      });
    });
  }

  close(id: string): Promise<void> {
    return this.prisma.client.$transaction(async (tx) => {
      const { status } = await lockCourse(tx, id);
      assertStatus(status, CourseStatus.published);
      await tx.course.update({
        where: { id },
        data: { status: CourseStatus.closed, closed_at: new Date() },
      });
    });
  }

  /** The courses the user sells alone. One published after `before` is left as it is. */
  async closeOwnCourses(author_id: string, before: Date): Promise<void> {
    await this.prisma.client.course.updateMany({
      where: {
        author_id,
        academy_id: null,
        status: CourseStatus.published,
        published_at: { lt: before },
        deleted_at: null,
      },
      data: { status: CourseStatus.closed, closed_at: before },
    });
  }
}

function assertStatus(status: CourseStatus, expected: CourseStatus): void {
  if (status !== expected) {
    throw new AppException(ErrorCode.COURSE_STATUS_CONFLICT);
  }
}
