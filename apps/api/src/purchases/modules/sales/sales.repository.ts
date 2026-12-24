import { Injectable } from '@nestjs/common';
import { PrismaService } from '@repo/backend/prisma';
import { PurchaseStatus } from '@repo/db';

@Injectable()
export class SalesRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Bought once, also if refunded later, or being bought now. */
  async hasSales(course_id: string): Promise<boolean> {
    const purchase = await this.prisma.client.purchase.findFirst({
      where: {
        course_id,
        OR: [
          {
            status: {
              in: [PurchaseStatus.completed, PurchaseStatus.refunded],
            },
          },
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
}
