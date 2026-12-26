import { Injectable } from '@nestjs/common';
import { CoursesPrismaService } from '../../prisma/courses-prisma.service';
import type { CourseModule, Prisma } from '../../prisma/generated/client';
import type { OutlineOrder } from '../../types/courses.types';
import { saveFileEvents } from '../files/course-files.repository';
import { lockFiles } from '../../../utils/lock-files.util';
import { lockCourse } from '../../utils/lock-course.util';
import { assertStillPublishable } from '../publishing/lecture-state.queries';

@Injectable()
export class CourseModulesRepository {
  constructor(private readonly prisma: CoursesPrismaService) {}

  /** Adds it after the last module. */
  create(
    course_id: string,
    data: { title: string; description?: string },
  ): Promise<CourseModule> {
    return this.prisma.client.$transaction(async (tx) => {
      await lockCourse(tx, course_id);
      const last = await tx.courseModule.aggregate({
        where: { course_id },
        _max: { position: true },
      });
      const position = (last._max.position ?? -1) + 1;
      return tx.courseModule.create({ data: { ...data, course_id, position } });
    });
  }

  /** `null` when the module was just deleted. */
  async update(
    id: string,
    data: Prisma.CourseModuleUncheckedUpdateInput,
  ): Promise<CourseModule | null> {
    const [updated] = await this.prisma.client.courseModule.updateManyAndReturn(
      { where: { id }, data },
    );
    return updated ?? null;
  }

  /**
   * Deletes its lectures too, and releases their files. Returns how many modules changed:
   * 0 when it was just deleted.
   */
  delete(courseId: string, id: string): Promise<number> {
    return this.prisma.client.$transaction(async (tx) => {
      const { status } = await lockCourse(tx, courseId);
      const lectures = await tx.lecture.findMany({
        where: { module_id: id },
        select: { video_id: true, files: { select: { file_id: true } } },
      });
      const dropped = lectures.flatMap(({ video_id, files }) => [
        ...(video_id ? [video_id] : []),
        ...files.map(({ file_id }) => file_id),
      ]);

      await lockFiles(tx, dropped);
      const deleted = await tx.courseModule.deleteMany({ where: { id } });
      await assertStillPublishable(tx, courseId, status);
      await saveFileEvents(tx, [{ added: [], dropped }]);
      return deleted.count;
    });
  }

  /** False when `order` does not hold exactly the modules and lectures of the course. */
  reorder(courseId: string, order: OutlineOrder): Promise<boolean> {
    const moduleIds = order.map(({ id }) => id);
    const lectures = order.flatMap(({ id, lecture_ids }) =>
      lecture_ids.map((lectureId, position) => ({
        id: lectureId,
        module_id: id,
        position,
      })),
    );
    const lectureIds = lectures.map(({ id }) => id);

    return this.prisma.client.$transaction(async (tx) => {
      await lockCourse(tx, courseId);
      const where = { course_id: courseId };
      const select = { id: true };
      const savedModules = await tx.courseModule.findMany({ where, select });
      const savedLectures = await tx.lecture.findMany({ where, select });
      if (
        !hasSameIds(savedModules, moduleIds) ||
        !hasSameIds(savedLectures, lectureIds)
      ) {
        return false;
      }

      await tx.$executeRaw`
        UPDATE "course_modules" AS saved SET "position" = sent.position
        FROM unnest(${moduleIds}::text[], ${moduleIds.map((_, i) => i)}::int[])
          AS sent(id, position)
        WHERE saved."id" = sent.id`;
      await tx.$executeRaw`
        UPDATE "lectures" AS saved
        SET "position" = sent.position, "module_id" = sent.module_id
        FROM unnest(
          ${lectureIds}::text[],
          ${lectures.map((lecture) => lecture.module_id)}::text[],
          ${lectures.map((lecture) => lecture.position)}::int[]
        ) AS sent(id, module_id, position)
        WHERE saved."id" = sent.id`;
      return true;
    });
  }
}

/** Each saved id once, and nothing else. */
function hasSameIds(saved: { id: string }[], sent: string[]): boolean {
  const ids = new Set(sent);
  return (
    sent.length === saved.length &&
    ids.size === saved.length &&
    saved.every(({ id }) => ids.has(id))
  );
}
