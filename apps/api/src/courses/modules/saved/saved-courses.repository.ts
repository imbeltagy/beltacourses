import { Injectable } from '@nestjs/common';
import { CoursesPrismaService } from '../../prisma/courses-prisma.service';
import { CourseStatus, type Prisma } from '../../prisma/generated/client';
import { COURSE_OMIT } from '../../access/course-access.types';
import { COURSE_CARD_INCLUDE } from '../../types/catalogue.types';
import { escapeLike } from '../../../utils/escape-like.util';
import type { ListLearnerCoursesQueryDto } from '../../dto/request/list-learner-courses.dto';

const LISTED = { status: CourseStatus.published, deleted_at: null };

@Injectable()
export class SavedCoursesRepository {
  constructor(private readonly prisma: CoursesPrismaService) {}

  async isPublished(id: string): Promise<boolean> {
    const course = await this.prisma.client.course.findFirst({
      where: { id, ...LISTED },
      select: { id: true },
    });
    return course !== null;
  }

  async add(user_id: string, course_id: string): Promise<void> {
    await this.prisma.client.savedCourse.createMany({
      data: [{ user_id, course_id }],
      skipDuplicates: true,
    });
  }

  async remove(user_id: string, course_id: string): Promise<void> {
    await this.prisma.client.savedCourse.deleteMany({
      where: { user_id, course_id },
    });
  }

  async isSaved(user_id: string, course_id: string): Promise<boolean> {
    const saved = await this.prisma.client.savedCourse.findUnique({
      where: { user_id_course_id: { user_id, course_id } },
    });
    return saved !== null;
  }

  /** Of the same courses as `findMany`. */
  async findIds(user_id: string): Promise<string[]> {
    const rows = await this.prisma.client.savedCourse.findMany({
      where: { user_id, course: LISTED },
      select: { course_id: true },
    });
    return rows.map((row) => row.course_id);
  }

  /** The saved courses that are published now, the last saved first. */
  async findMany(
    user_id: string,
    { search, page, limit }: ListLearnerCoursesQueryDto,
  ) {
    const where: Prisma.SavedCourseWhereInput = {
      user_id,
      course: {
        ...LISTED,
        ...(search
          ? { title: { contains: escapeLike(search), mode: 'insensitive' } }
          : {}),
      },
    };
    const [rows, total] = await this.prisma.client.$transaction([
      this.prisma.client.savedCourse.findMany({
        where,
        include: {
          course: { omit: COURSE_OMIT, include: COURSE_CARD_INCLUDE },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ created_at: 'desc' }, { course_id: 'asc' }],
      }),
      this.prisma.client.savedCourse.count({ where }),
    ]);
    return { items: rows.map((row) => row.course), total };
  }
}
