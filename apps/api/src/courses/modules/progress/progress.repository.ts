import { Injectable } from '@nestjs/common';
import { PrismaService } from '@repo/backend/prisma';
import {
  findCompletionRows,
  findCourseSteps,
} from '../../utils/progress.queries';

type Completion = { user_id: string; lecture_id: string; course_id: string };

@Injectable()
export class ProgressRepository {
  constructor(private readonly prisma: PrismaService) {}

  findSteps(courseIds: string[]) {
    return findCourseSteps(this.prisma.client, courseIds);
  }

  findRows(userId: string, courseIds: string[]) {
    return findCompletionRows(this.prisma.client, userId, courseIds);
  }

  async isOwned(user_id: string, course_id: string): Promise<boolean> {
    const owned = await this.prisma.client.ownedCourse.findFirst({
      where: { user_id, course_id, revoked_at: null },
      select: { purchase_id: true },
    });
    return owned !== null;
  }

  /** Completing again keeps the first time. */
  async complete(completion: Completion): Promise<void> {
    const completed_at = new Date();
    const { user_id, lecture_id } = completion;
    await this.prisma.client.$transaction([
      this.prisma.client.lectureCompletion.createMany({
        data: [{ ...completion, completed_at }],
        skipDuplicates: true,
      }),
      this.prisma.client.lectureCompletion.updateMany({
        where: { user_id, lecture_id, completed_at: null },
        data: { completed_at },
      }),
    ]);
  }

  /** Keeps the row, so the next lecture stays open. */
  async undo(user_id: string, lecture_id: string): Promise<void> {
    await this.prisma.client.lectureCompletion.updateMany({
      where: { user_id, lecture_id },
      data: { completed_at: null },
    });
  }
}
