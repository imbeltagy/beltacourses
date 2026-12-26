import { Injectable } from '@nestjs/common';
import { PurchasesPrismaService } from '../../prisma/purchases-prisma.service';
import { PurchaseStatus } from '../../prisma/generated/client';
import type { PaidPurchase } from '../../types/purchases.types';

const PAID = [PurchaseStatus.completed, PurchaseStatus.refunded];

@Injectable()
export class SalesRepository {
  constructor(private readonly prisma: PurchasesPrismaService) {}

  /** Bought once, also if refunded later, or being bought now. */
  async hasSales(course_id: string): Promise<boolean> {
    const purchase = await this.prisma.client.purchase.findFirst({
      where: {
        course_id,
        OR: [
          { status: { in: PAID } },
          {
            status: PurchaseStatus.pending,
            expires_at: { gt: new Date() },
          },
        ],
      },
      select: { id: true },
    });
    return purchase !== null;
  }

  findLastPaid(
    student_id: string,
    course_id: string,
  ): Promise<PaidPurchase | null> {
    return this.prisma.client.purchase.findFirst({
      where: { student_id, course_id, status: { in: PAID } },
      orderBy: { completed_at: 'desc' },
      select: { id: true, status: true, completed_at: true },
    });
  }
}
