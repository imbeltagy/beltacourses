import { Injectable } from '@nestjs/common';
import type { EmailLocale } from '@repo/backend/email';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { Paginated } from '@repo/backend/pagination';
import {
  PurchaseStatus,
  type RefundRequest,
} from '../../prisma/generated/client';
import { CoursesFacade } from '../../../courses/courses.facade';
import { AccountEmailsService } from '../../../email/account-emails.service';
import { OutboxService } from '../../../events/outbox.service';
import { IamFacade } from '../../../iam/iam.facade';
import type { ListRefundRequestsQueryDto } from '../../dto/request/list-refund-requests.dto';
import type {
  RefundRequestWithPurchase,
  StaffPurchase,
  StaffRefundRequest,
  StaffRefundRequestDetails,
} from '../../types/purchases.types';
import { PurchasesService } from '../purchase/purchases.service';
import { RefundsRepository } from './refunds.repository';

@Injectable()
export class RefundsService {
  constructor(
    private readonly refundsRepository: RefundsRepository,
    private readonly purchases: PurchasesService,
    private readonly courses: CoursesFacade,
    private readonly iam: IamFacade,
    private readonly emails: AccountEmailsService,
    private readonly outbox: OutboxService,
  ) {}

  async create(
    studentId: string,
    purchaseId: string,
    reason: string,
  ): Promise<RefundRequest> {
    const purchase = await this.purchases.findOfStudent(studentId, purchaseId);
    if (purchase.status !== PurchaseStatus.completed) {
      throw new AppException(ErrorCode.REFUND_NOT_ALLOWED);
    }
    if (purchase.price_cents === 0) {
      throw new AppException(
        ErrorCode.REFUND_NOT_ALLOWED,
        'A free course is not refunded: nothing was paid.',
      );
    }
    return this.refundsRepository.create(purchase, reason);
  }

  async list(
    query: ListRefundRequestsQueryDto,
  ): Promise<Paginated<StaffRefundRequest>> {
    const { items, total } = await this.refundsRepository.findMany(query);
    return {
      data: await this.describePurchases(items),
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  async findDetails(id: string): Promise<StaffRefundRequestDetails> {
    const rows = await this.describePurchases([await this.find(id)]);
    const request = rows[0] as StaffRefundRequest;
    const progress_percent = await this.courses.findProgressPercent(
      request.purchase.student_id,
      request.purchase.course_id,
    );
    return { ...request, progress_percent };
  }

  async approve(id: string, adminId: string): Promise<void> {
    const request = await this.find(id);
    const eventIds = await this.refundsRepository.approve(request, adminId);
    await this.outbox.deliverNow(eventIds);
  }

  /** The student gets the reason by email, when the account still exists. */
  async reject(
    id: string,
    adminId: string,
    reason: string,
    locale: EmailLocale,
  ): Promise<void> {
    const { purchase } = await this.find(id);
    await this.refundsRepository.reject(id, adminId, reason);

    const student = await this.iam.findContact(purchase.student_id);
    if (!student) return;
    await this.emails.sendRefundRejected(
      student,
      { courseTitle: purchase.course_title, reason },
      locale,
    );
  }

  private async find(id: string): Promise<RefundRequestWithPurchase> {
    const request = await this.refundsRepository.findById(id);
    if (!request) throw new AppException(ErrorCode.REFUND_REQUEST_NOT_FOUND);
    return request;
  }

  private async describePurchases(
    requests: RefundRequestWithPurchase[],
  ): Promise<StaffRefundRequest[]> {
    const purchases = await this.purchases.describeForStaff(
      requests.map(({ purchase }) => purchase),
    );
    return requests.map((request, index) => ({
      ...request,
      purchase: purchases[index] as StaffPurchase,
    }));
  }
}
