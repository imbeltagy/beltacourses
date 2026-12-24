import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { PrismaService } from '@repo/backend/prisma';
import { CourseStatus, type Prisma } from '@repo/db';
import {
  COURSE_OMIT,
  type CourseSummary,
} from '../../../iam/access/access.types';
import type { ListCoursesQueryDto } from '../../dto/request/list-courses.dto';
import {
  LISTED_COURSE_INCLUDE,
  OUTLINE_INCLUDE,
  type CountedCourse,
  type CourseChanges,
  type CourseWithOutline,
  type NewCourse,
} from '../../types/courses.types';
import {
  assertUnused,
  findTextFiles,
  lockFiles,
  replaceFile,
  replaceImages,
  saveFileEvents,
} from '../files/course-files.repository';
import { findLockedCourse, lockCourse } from '../../utils/lock-course.util';

@Injectable()
export class CoursesRepository {
  constructor(private readonly prisma: PrismaService) {}

  create({
    thumbnail,
    images = { urls: [], uploads: [] },
    ...data
  }: NewCourse): Promise<CourseSummary> {
    const files = [
      thumbnail.id,
      ...(data.intro_video_id ? [data.intro_video_id] : []),
    ];
    return this.prisma.client.$transaction(async (tx) => {
      await lockFiles(tx, [...files, ...images.uploads.map(({ id }) => id)]);
      await assertUnused(tx, files);

      const course = await tx.course.create({
        data: {
          ...data,
          thumbnail_id: thumbnail.id,
          thumbnail_url: thumbnail.url,
        },
        omit: COURSE_OMIT,
      });
      await saveFileEvents(tx, [
        { added: files, dropped: [] },
        await replaceImages(
          tx,
          { course_id: course.id, lecture_id: null },
          images,
        ),
      ]);
      return course;
    });
  }

  findWithOutline(id: string): Promise<CourseWithOutline | null> {
    return this.prisma.client.course.findFirst({
      where: { id, deleted_at: null },
      include: OUTLINE_INCLUDE,
    });
  }

  async findMany(
    query: ListCoursesQueryDto,
  ): Promise<{ items: CountedCourse[]; total: number }> {
    const where: Prisma.CourseWhereInput = {
      deleted_at: null,
      author_id: query.author_id,
      academy_id: query.academy_id,
      status: query.status,
      ...(query.search
        ? { title: { contains: query.search, mode: 'insensitive' } }
        : {}),
    };

    const [items, total] = await this.prisma.client.$transaction([
      this.prisma.client.course.findMany({
        where,
        omit: COURSE_OMIT,
        include: LISTED_COURSE_INCLUDE,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      }),
      this.prisma.client.course.count({ where }),
    ]);

    return { items, total };
  }

  update(
    id: string,
    { thumbnail, images, ...data }: CourseChanges,
  ): Promise<CourseSummary> {
    const introduction = { course_id: id, lecture_id: null };

    return this.prisma.client.$transaction(async (tx) => {
      await lockCourse(tx, id);
      const current = await tx.course.findUniqueOrThrow({ where: { id } });
      const changes = [
        replaceFile(current.thumbnail_id, thumbnail?.id),
        replaceFile(current.intro_video_id, data.intro_video_id),
      ];

      const added = changes.flatMap((change) => change.added);
      await lockFiles(tx, [
        ...added,
        ...changes.flatMap(({ dropped }) => dropped),
        ...(images?.uploads.map((file) => file.id) ?? []),
        ...(images ? await findTextFiles(tx, introduction) : []),
      ]);
      await assertUnused(tx, added);

      const course = await tx.course.update({
        where: { id },
        data: {
          ...data,
          thumbnail_id: thumbnail?.id,
          thumbnail_url: thumbnail?.url,
        },
        omit: COURSE_OMIT,
      });
      if (images) changes.push(await replaceImages(tx, introduction, images));
      await saveFileEvents(tx, changes);
      return course;
    });
  }

  /** Returns how many rows changed: 0 when the course was just deleted. */
  async setPrice(id: string, price_cents: number): Promise<number> {
    const result = await this.prisma.client.course.updateMany({
      where: { id, deleted_at: null },
      data: { price_cents },
    });
    return result.count;
  }

  /** `hasSales` is asked with the course locked (design doc 13). */
  softDelete(id: string, hasSales: () => Promise<boolean>): Promise<void> {
    return this.prisma.client.$transaction(async (tx) => {
      await lockCourse(tx, id);
      if (await hasSales()) {
        throw new AppException(ErrorCode.COURSE_HAS_PURCHASES);
      }
      await tx.course.update({
        where: { id },
        data: { deleted_at: new Date() },
      });
    });
  }

  findSummary(id: string): Promise<CourseSummary | null> {
    return this.prisma.client.course.findFirst({
      where: { id, deleted_at: null },
      omit: COURSE_OMIT,
    });
  }

  /** Waits for a change of the course that is being saved, then answers from it. */
  isPublished(id: string): Promise<boolean> {
    return this.prisma.client.$transaction(async (tx) => {
      const course = await findLockedCourse(tx, id);
      return course?.status === CourseStatus.published;
    });
  }
}
