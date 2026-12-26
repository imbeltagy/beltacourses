import { Injectable } from '@nestjs/common';
import { CoursesPrismaService } from '../../prisma/courses-prisma.service';
import { isCourseOwned } from '../../utils/owned.queries';
import { openReached } from '../../utils/progress.queries';

type Completion = { user_id: string; lecture_id: string; course_id: string };

@Injectable()
export class ProgressRepository {
  constructor(private readonly prisma: CoursesPrismaService) {}

  openReached(userId: string, courseIds: string[]) {
    return openReached(this.prisma.client, userId, courseIds);
  }

  isOwned(userId: string, courseId: string): Promise<boolean> {
    return isCourseOwned(this.prisma.client, userId, courseId);
  }

  /** Completing again keeps the first time. */
  async complete(completion: Completion): Promise<void> {
    const now = new Date();
    const { user_id, lecture_id } = completion;
    await this.prisma.client.$transaction([
      this.prisma.client.lectureCompletion.createMany({
        data: [{ ...completion, completed_at: now }],
        skipDuplicates: true,
      }),
      this.prisma.client.lectureCompletion.updateMany({
        where: { user_id, lecture_id, completed_at: null },
        data: { completed_at: now },
      }),
    ]);
  }
}
