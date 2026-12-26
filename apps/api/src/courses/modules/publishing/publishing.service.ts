import { Injectable } from '@nestjs/common';
import { CourseStatus } from '../../prisma/generated/client';
import { AcademiesFacade } from '../../../iam/academies.facade';
import type { CourseSummary } from '../../access/course-access.types';
import { PurchasesFacade } from '../../../purchases/purchases.facade';
import type { PublishState } from '../../types/courses.types';
import { missingRequirements } from '../../utils/publish-requirements.util';
import { PublishingRepository } from './publishing.repository';

@Injectable()
export class PublishingService {
  constructor(
    private readonly publishingRepository: PublishingRepository,
    private readonly academies: AcademiesFacade,
    private readonly purchases: PurchasesFacade,
  ) {}

  /** What a draft still needs. Nothing for any other status. */
  async findPublishState(course: CourseSummary): Promise<PublishState> {
    if (course.status !== CourseStatus.draft) {
      return { missing_to_publish: [], empty_lecture_ids: [] };
    }
    const lectures = await this.publishingRepository.findLectureState(
      course.id,
    );
    return {
      missing_to_publish: missingRequirements({
        price_cents: course.price_cents,
        lectures,
        lacks_profit_share: await this.lacksProfitShare(course),
      }),
      empty_lecture_ids: lectures.empty_ids,
    };
  }

  /** A share is never taken away once set, so it is safe to read before the course is locked. */
  async publish(course: CourseSummary): Promise<void> {
    await this.publishingRepository.publish(
      course.id,
      await this.lacksProfitShare(course),
    );
  }

  unpublish(id: string): Promise<void> {
    return this.publishingRepository.unpublish(id, () =>
      this.purchases.hasSales(id),
    );
  }

  close(id: string): Promise<void> {
    return this.publishingRepository.close(id);
  }

  private async lacksProfitShare({
    academy_id,
    author_id,
  }: CourseSummary): Promise<boolean> {
    if (!academy_id || !author_id) return false;
    const share = await this.academies.findProfitShare(academy_id, author_id);
    return share === null;
  }
}
