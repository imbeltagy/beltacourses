import { Injectable } from '@nestjs/common';
import { CoursesPrismaService } from '../../prisma/courses-prisma.service';
import type { Prisma } from '../../prisma/generated/client';
import { COURSE_OMIT } from '../../access/course-access.types';
import { COURSE_CARD_INCLUDE } from '../../types/catalogue.types';
import { escapeLike } from '../../../utils/escape-like.util';
import { isCourseOwned } from '../../utils/owned.queries';
import type { ListLearnerCoursesQueryDto } from '../../dto/request/list-learner-courses.dto';

export type PurchasedCourse = {
  purchase_id: string;
  user_id: string;
  course_id: string;
};

@Injectable()
export class OwnedCoursesRepository {
  constructor(private readonly prisma: CoursesPrismaService) {}

  /** A purchase that already has its row, revoked or not, is left as it is. */
  async grant(owned: PurchasedCourse): Promise<void> {
    await this.prisma.client.ownedCourse.createMany({
      data: [owned],
      skipDuplicates: true,
    });
  }

  /** Also before `grant`: the revoked row then keeps the late grant out. */
  async revoke(owned: PurchasedCourse): Promise<void> {
    const revoked_at = new Date();
    await this.prisma.client.$transaction([
      this.prisma.client.ownedCourse.createMany({
        data: [{ ...owned, revoked_at }],
        skipDuplicates: true,
      }),
      this.prisma.client.ownedCourse.updateMany({
        where: { purchase_id: owned.purchase_id, revoked_at: null },
        data: { revoked_at },
      }),
    ]);
  }

  isOwned(userId: string, courseId: string): Promise<boolean> {
    return isCourseOwned(this.prisma.client, userId, courseId);
  }

  /** Closed ones too, the last bought first. */
  async findMany(
    user_id: string,
    { search, page, limit }: ListLearnerCoursesQueryDto,
  ) {
    const where: Prisma.OwnedCourseWhereInput = {
      user_id,
      revoked_at: null,
      course: {
        deleted_at: null,
        ...(search
          ? { title: { contains: escapeLike(search), mode: 'insensitive' } }
          : {}),
      },
    };
    const [rows, total] = await this.prisma.client.$transaction([
      this.prisma.client.ownedCourse.findMany({
        where,
        include: {
          course: { omit: COURSE_OMIT, include: COURSE_CARD_INCLUDE },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ created_at: 'desc' }, { purchase_id: 'asc' }],
      }),
      this.prisma.client.ownedCourse.count({ where }),
    ]);
    return { items: rows.map((row) => row.course), total };
  }
}
