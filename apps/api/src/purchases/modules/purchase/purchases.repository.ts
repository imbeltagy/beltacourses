import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { PurchasesPrismaService } from '../../prisma/purchases-prisma.service';
import {
  PurchaseStatus,
  type Prisma,
  type Purchase,
} from '../../prisma/generated/client';
import { saveEvents } from '../../../events/save-events.util';
import { toDayRange } from '../../../utils/day-range.util';
import { escapeLike } from '../../../utils/escape-like.util';
import type { ListStaffPurchasesQueryDto } from '../../dto/request/list-staff-purchases.dto';
import {
  PURCHASE_INCLUDE,
  type NewPurchase,
  type PurchaseWithRequests,
} from '../../types/purchases.types';
import { expireDuePurchases } from '../../utils/expire-purchases.util';
import { lockPurchases } from '../../utils/lock-purchase.util';
import { toPurchaseNumber } from '../../utils/purchase-number.util';

const HELD = [PurchaseStatus.pending, PurchaseStatus.completed];

@Injectable()
export class PurchasesRepository {
  constructor(private readonly prisma: PurchasesPrismaService) {}

  /** The open or completed purchase of the course, if there is one. */
  async findHeld(
    student_id: string,
    course_id: string,
  ): Promise<Purchase | null> {
    const pair = { student_id, course_id };
    await expireDuePurchases(this.prisma.client, pair);
    return this.prisma.client.purchase.findFirst({
      where: { ...pair, status: { in: HELD } },
    });
  }

  /** `created` is false when another request got there first. */
  create(data: NewPurchase): Promise<{ purchase: Purchase; created: boolean }> {
    const { student_id, course_id } = data;
    return this.prisma.client.$transaction(async (tx) => {
      await lockPurchases(tx, student_id, course_id);
      await expireDuePurchases(tx, { student_id, course_id });
      const held = await tx.purchase.findFirst({
        where: { student_id, course_id, status: { in: HELD } },
      });
      if (held) return { purchase: held, created: false };

      return {
        purchase: await tx.purchase.create({ data }),
        created: true,
      };
    });
  }

  async removePending(id: string): Promise<void> {
    await this.prisma.client.purchase.deleteMany({
      where: { id, status: PurchaseStatus.pending },
    });
  }

  /**
   * Also for an expired purchase: the money may arrive late. A completed or refunded one is
   * left as it is, with no events: the same confirmation may arrive twice.
   */
  complete(id: string): Promise<{ purchase: Purchase; eventIds: string[] }> {
    return this.prisma.client.$transaction(async (tx) => {
      const found = await tx.purchase.findUnique({ where: { id } });
      if (!found) throw new AppException(ErrorCode.PURCHASE_NOT_FOUND);
      const { student_id, course_id } = found;
      await lockPurchases(tx, student_id, course_id);

      const purchase = await tx.purchase.findUniqueOrThrow({ where: { id } });
      if (
        purchase.status === PurchaseStatus.completed ||
        purchase.status === PurchaseStatus.refunded
      ) {
        return { purchase, eventIds: [] };
      }
      await this.giveWayTo(tx, purchase);

      const completed = await tx.purchase.update({
        where: { id },
        data: {
          status: PurchaseStatus.completed,
          completed_at: new Date(),
        },
      });
      const eventIds = await saveEvents(tx, [
        {
          name: 'purchase.completed',
          payload: { purchase_id: id, user_id: student_id, course_id },
        },
      ]);
      return { purchase: completed, eventIds };
    });
  }

  findOfStudent(
    id: string,
    student_id: string,
  ): Promise<PurchaseWithRequests | null> {
    return this.findOne({ id, student_id });
  }

  findById(id: string): Promise<PurchaseWithRequests | null> {
    return this.findOne({ id });
  }

  /** The newest first. Without `studentId`, everyone's. */
  async findMany(
    {
      status,
      search,
      created_from,
      created_to,
      page,
      limit,
    }: ListStaffPurchasesQueryDto,
    student_id?: string,
  ): Promise<{ items: PurchaseWithRequests[]; total: number }> {
    await expireDuePurchases(this.prisma.client, { student_id });
    const where: Prisma.PurchaseWhereInput = {
      student_id,
      status,
      created_at: toDayRange(created_from, created_to),
      ...(search ? { OR: matching(search) } : {}),
    };
    const [items, total] = await this.prisma.client.$transaction([
      this.prisma.client.purchase.findMany({
        where,
        include: PURCHASE_INCLUDE,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      }),
      this.prisma.client.purchase.count({ where }),
    ]);
    return { items, total };
  }

  private async findOne(
    where: Prisma.PurchaseWhereInput,
  ): Promise<PurchaseWithRequests | null> {
    await expireDuePurchases(this.prisma.client, where);
    return this.prisma.client.purchase.findFirst({
      where,
      include: PURCHASE_INCLUDE,
    });
  }

  /** A newer pending purchase of the course makes room; a completed one does not. */
  private async giveWayTo(
    tx: Prisma.TransactionClient,
    { id, student_id, course_id }: Purchase,
  ): Promise<void> {
    const others = { student_id, course_id, id: { not: id } };
    const bought = await tx.purchase.findFirst({
      where: { ...others, status: PurchaseStatus.completed },
      select: { id: true },
    });
    if (bought) throw new AppException(ErrorCode.COURSE_ALREADY_OWNED);

    await tx.purchase.updateMany({
      where: { ...others, status: PurchaseStatus.pending },
      data: { status: PurchaseStatus.expired },
    });
  }
}

/** By the title of the course, or by the number of the purchase. */
function matching(search: string): Prisma.PurchaseWhereInput[] {
  const number = toPurchaseNumber(search);
  return [
    { course_title: { contains: escapeLike(search), mode: 'insensitive' } },
    ...(number === undefined ? [] : [{ number }]),
  ];
}
