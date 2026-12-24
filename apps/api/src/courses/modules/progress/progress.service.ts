import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { progressOf, type Progress } from '../../utils/progress.util';
import { ProgressRepository } from './progress.repository';

@Injectable()
export class ProgressService {
  constructor(private readonly progressRepository: ProgressRepository) {}

  /** For a course the caller owns: others have no progress. */
  async findForOwner(userId: string, courseId: string): Promise<Progress> {
    await this.assertOwned(userId, courseId);
    return this.findOne(userId, courseId);
  }

  async complete(
    userId: string,
    courseId: string,
    lectureId: string,
  ): Promise<Progress> {
    await this.assertOwned(userId, courseId);
    await this.progressRepository.complete({
      user_id: userId,
      course_id: courseId,
      lecture_id: lectureId,
    });
    return this.findOne(userId, courseId);
  }

  async undo(
    userId: string,
    courseId: string,
    lectureId: string,
  ): Promise<Progress> {
    await this.assertOwned(userId, courseId);
    await this.progressRepository.undo(userId, lectureId);
    return this.findOne(userId, courseId);
  }

  async findOne(userId: string, courseId: string): Promise<Progress> {
    const progressIn = await this.findMany(userId, [courseId]);
    return progressIn(courseId);
  }

  /** With one question for a whole list. */
  async findMany(
    userId: string,
    courseIds: string[],
  ): Promise<(courseId: string) => Progress> {
    const [steps, rows] = await Promise.all([
      this.progressRepository.findSteps(courseIds),
      this.progressRepository.findRows(userId, courseIds),
    ]);
    return (courseId) =>
      progressOf(
        steps.filter((step) => step.course_id === courseId),
        rows.filter((row) => row.course_id === courseId),
      );
  }

  private async assertOwned(userId: string, courseId: string): Promise<void> {
    if (!(await this.progressRepository.isOwned(userId, courseId))) {
      throw new AppException(ErrorCode.FORBIDDEN);
    }
  }
}
