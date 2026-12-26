import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { CoursesPrismaService } from '../../prisma/courses-prisma.service';
import type { Lecture } from '../../prisma/generated/client';
import type { LectureChanges, NewLecture } from '../../types/courses.types';
import {
  assertUnused,
  findTextFiles,
  replaceFile,
  replaceImages,
  saveFileEvents,
} from '../files/course-files.repository';
import { lockFiles } from '../../../utils/lock-files.util';
import { lockCourse } from '../../utils/lock-course.util';
import { assertStillPublishable } from '../publishing/lecture-state.queries';

@Injectable()
export class LecturesRepository {
  constructor(private readonly prisma: CoursesPrismaService) {}

  /** Adds it after the last lecture of the module. */
  create(
    course_id: string,
    module_id: string,
    { images = { urls: [], uploads: [] }, ...data }: NewLecture,
  ): Promise<Lecture> {
    const videos = data.video_id ? [data.video_id] : [];
    return this.prisma.client.$transaction(async (tx) => {
      const { status } = await lockCourse(tx, course_id);
      const module = await tx.courseModule.findUnique({
        where: { id: module_id },
      });
      if (!module) throw new AppException(ErrorCode.COURSE_MODULE_NOT_FOUND);

      await lockFiles(tx, [...videos, ...images.uploads.map(({ id }) => id)]);
      await assertUnused(tx, videos);

      const last = await tx.lecture.aggregate({
        where: { module_id },
        _max: { position: true },
      });
      const lecture = await tx.lecture.create({
        data: {
          ...data,
          course_id,
          module_id,
          position: (last._max.position ?? -1) + 1,
        },
      });
      await assertStillPublishable(tx, course_id, status);
      await saveFileEvents(tx, [
        { added: videos, dropped: [] },
        await replaceImages(tx, { course_id, lecture_id: lecture.id }, images),
      ]);
      return lecture;
    });
  }

  findById(id: string): Promise<Lecture | null> {
    return this.prisma.client.lecture.findUnique({ where: { id } });
  }

  /** `null` when the lecture was just deleted. */
  update(
    courseId: string,
    id: string,
    { images, ...data }: LectureChanges,
  ): Promise<Lecture | null> {
    const content = { course_id: courseId, lecture_id: id };

    return this.prisma.client.$transaction(async (tx) => {
      const { status } = await lockCourse(tx, courseId);
      const current = await tx.lecture.findUnique({ where: { id } });
      if (!current) return null;

      const video = replaceFile(current.video_id, data.video_id);
      await lockFiles(tx, [
        ...video.added,
        ...video.dropped,
        ...(images?.uploads.map((file) => file.id) ?? []),
        ...(images ? await findTextFiles(tx, content) : []),
      ]);
      await assertUnused(tx, video.added);

      const updated = await tx.lecture.update({ where: { id }, data });
      await assertStillPublishable(tx, courseId, status);
      await saveFileEvents(tx, [
        video,
        ...(images ? [await replaceImages(tx, content, images)] : []),
      ]);
      return updated;
    });
  }

  /** Releases its files. Returns how many lectures changed: 0 when it was just deleted. */
  delete(courseId: string, id: string): Promise<number> {
    return this.prisma.client.$transaction(async (tx) => {
      const { status } = await lockCourse(tx, courseId);
      const lecture = await tx.lecture.findUnique({ where: { id } });
      if (!lecture) return 0;

      const dropped = [
        ...(lecture.video_id ? [lecture.video_id] : []),
        ...(await findTextFiles(tx, { course_id: courseId, lecture_id: id })),
      ];
      await lockFiles(tx, dropped);
      await tx.lecture.delete({ where: { id } });
      await assertStillPublishable(tx, courseId, status);
      await saveFileEvents(tx, [{ added: [], dropped }]);
      return 1;
    });
  }
}
