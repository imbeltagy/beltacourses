import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { PurchasesPrismaService } from '../../prisma/purchases-prisma.service';
import {
  PurchaseStatus,
  RefundRequestStatus,
  type Prisma,
  type Purchase,
  type RefundRequest,
} from '../../prisma/generated/client';
import { saveEvents } from '../../../events/save-events.util';
import type { ListRefundRequestsQueryDto } from '../../dto/request/list-refund-requests.dto';
import {
  REFUND_REQUEST_INCLUDE,
  type RefundRequestWithPurchase,
} from '../../types/purchases.types';
import { lockPurchases } from '../../utils/lock-purchase.util';

@Injectable()
export class RefundsRepository {
  constructor(private readonly prisma: PurchasesPrismaService) {}

  /** One open request per purchase, and only while it is completed. */
  create(purchase: Purchase, reason: string): Promise<RefundRequest> {
    const { id: purchase_id, student_id, course_id } = purchase;
    return this.prisma.client.$transaction(async (tx) => {
      await lockPurchases(tx, student_id, course_id);
      const completed = await tx.purchase.findFirst({
        where: { id: purchase_id, status: PurchaseStatus.completed },
        select: { id: true },
      });
      if (!completed) throw new AppException(ErrorCode.REFUND_NOT_ALLOWED);

      const open = await tx.refundRequest.findFirst({
        where: { purchase_id, status: RefundRequestStatus.pending },
        select: { id: true },
      });
      if (open) throw new AppException(ErrorCode.REFUND_ALREADY_REQUESTED);

      return tx.refundRequest.create({ data: { purchase_id, reason } });
    });
  }

  findById(id: string): Promise<RefundRequestWithPurchase | null> {
    return this.prisma.client.refundRequest.findUnique({
      where: { id },
      include: REFUND_REQUEST_INCLUDE,
    });
  }

  /** The waiting ones oldest first, any other view newest first. */
  async findMany({ status, page, limit }: ListRefundRequestsQueryDto): Promise<{
    items: RefundRequestWithPurchase[];
    total: number;
  }> {
    const order: Prisma.SortOrder =
      status === RefundRequestStatus.pending ? 'asc' : 'desc';
    const [items, total] = await this.prisma.client.$transaction([
      this.prisma.client.refundRequest.findMany({
        where: { status },
        include: REFUND_REQUEST_INCLUDE,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ created_at: order }, { id: order }],
      }),
      this.prisma.client.refundRequest.count({ where: { status } }),
    ]);
    return { items, total };
  }

  /** Marks the request and the purchase and saves the event, whose id it gives, or nothing. */
  approve(
    { id, purchase }: RefundRequestWithPurchase,
    decided_by: string,
  ): Promise<string[]> {
    const { id: purchase_id, student_id, course_id } = purchase;
    return this.prisma.client.$transaction(async (tx) => {
      await lockPurchases(tx, student_id, course_id);
      await this.decide(tx, id, {
        status: RefundRequestStatus.approved,
        decided_by,
      });

      const refunded = await tx.purchase.updateMany({
        where: { id: purchase_id, status: PurchaseStatus.completed },
        data: { status: PurchaseStatus.refunded, refunded_at: new Date() },
      });
      if (refunded.count === 0) {
        throw new AppException(ErrorCode.PURCHASE_STATUS_CONFLICT);
      }
      return saveEvents(tx, [
        {
          name: 'purchase.refunded',
          payload: { purchase_id, user_id: student_id, course_id },
        },
      ]);
    });
  }

  reject(id: string, decided_by: string, decision_reason: string) {
    return this.decide(this.prisma.client, id, {
      status: RefundRequestStatus.rejected,
      decided_by,
      decision_reason,
    });
  }

  /** Of two decisions at once, the second finds nothing pending. */
  private async decide(
    client: Prisma.TransactionClient,
    id: string,
    decision: Pick<
      Prisma.RefundRequestUpdateManyMutationInput,
      'status' | 'decided_by' | 'decision_reason'
    >,
  ): Promise<void> {
    const decided = await client.refundRequest.updateMany({
      where: { id, status: RefundRequestStatus.pending },
      data: { ...decision, decided_at: new Date() },
    });
    if (decided.count === 0) {
      throw new AppException(ErrorCode.REFUND_ALREADY_DECIDED);
    }
  }
}
