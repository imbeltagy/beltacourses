import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { Paginated } from '@repo/backend/pagination';
import { CourseStatus } from '../../../courses/prisma/generated/enums';
import { PurchaseStatus, type Purchase } from '../../prisma/generated/client';
import { AcademiesFacade } from '../../../iam/academies.facade';
import { CoursesFacade } from '../../../courses/courses.facade';
import type { SaleFacts } from '../../../courses/types/learning.types';
import { OutboxService } from '../../../events/outbox.service';
import { IamFacade } from '../../../iam/iam.facade';
import { PENDING_PURCHASE_TTL_MS } from '../../constants/purchases.constants';
import type { ListPurchasesQueryDto } from '../../dto/request/list-purchases.dto';
import type { ListStaffPurchasesQueryDto } from '../../dto/request/list-staff-purchases.dto';
import type {
  MyPurchase,
  NewPurchase,
  PurchaseWithRequests,
  StaffPurchase,
} from '../../types/purchases.types';
import { splitPrice } from '../../utils/split.util';
import { PlatformFeesService } from '../platform-fees/platform-fees.service';
import { PurchasesRepository } from './purchases.repository';

@Injectable()
export class PurchasesService {
  constructor(
    private readonly purchasesRepository: PurchasesRepository,
    private readonly courses: CoursesFacade,
    private readonly academies: AcademiesFacade,
    private readonly fees: PlatformFeesService,
    private readonly iam: IamFacade,
    private readonly outbox: OutboxService,
  ) {}

  /** The open pending purchase, or a new one. A free course is bought at once. */
  async buy(studentId: string, courseId: string): Promise<Purchase> {
    const held = await this.purchasesRepository.findHeld(studentId, courseId);
    if (held) return this.resume(held);

    const data = await this.price(studentId, courseId);
    const { purchase, created } = await this.purchasesRepository.create(data);
    if (created) await this.assertStillForSale(purchase);
    return this.resume(purchase);
  }

  /**
   * Stands in for the payment until Stripe confirms it (T-011), for the buyer only.
   */
  async complete(studentId: string, id: string): Promise<Purchase> {
    await this.findOfStudent(studentId, id);
    const purchase = await this.confirmPayment(id);
    if (purchase.status === PurchaseStatus.refunded) {
      throw new AppException(ErrorCode.PURCHASE_STATUS_CONFLICT);
    }
    return purchase;
  }

  /**
   * What a payment confirmation does, also T-011's webhook. Safe to repeat: a completed or
   * refunded purchase stays as it is.
   */
  async confirmPayment(id: string): Promise<Purchase> {
    const { purchase, eventIds } = await this.purchasesRepository.complete(id);
    await this.outbox.deliverNow(eventIds);
    return purchase;
  }

  async findPending(
    studentId: string,
    courseId: string,
  ): Promise<Purchase | null> {
    const held = await this.purchasesRepository.findHeld(studentId, courseId);
    return held?.status === PurchaseStatus.pending ? held : null;
  }

  async findOfStudent(
    studentId: string,
    id: string,
  ): Promise<PurchaseWithRequests> {
    const purchase = await this.purchasesRepository.findOfStudent(
      id,
      studentId,
    );
    if (!purchase) throw new AppException(ErrorCode.PURCHASE_NOT_FOUND);
    return purchase;
  }

  async findDetails(studentId: string, id: string): Promise<MyPurchase> {
    const rows = await this.addSold([await this.findOfStudent(studentId, id)]);
    return rows[0] as MyPurchase;
  }

  async listOfStudent(
    studentId: string,
    query: ListPurchasesQueryDto,
  ): Promise<Paginated<MyPurchase>> {
    const { items, total } = await this.purchasesRepository.findMany(
      query,
      studentId,
    );
    return {
      data: await this.addSold(items),
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  async list(
    query: ListStaffPurchasesQueryDto,
  ): Promise<Paginated<StaffPurchase>> {
    const { items, total } = await this.purchasesRepository.findMany(query);
    return {
      data: await this.describeForStaff(items),
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  async findForStaff(id: string): Promise<StaffPurchase> {
    const purchase = await this.purchasesRepository.findById(id);
    if (!purchase) throw new AppException(ErrorCode.PURCHASE_NOT_FOUND);
    const rows = await this.describeForStaff([purchase]);
    return rows[0] as StaffPurchase;
  }

  /** Purchases with what was sold, by whom and to whom, in the same order. */
  async describeForStaff(
    purchases: PurchaseWithRequests[],
  ): Promise<StaffPurchase[]> {
    const [rows, users] = await Promise.all([
      this.addSold(purchases),
      this.iam.findUserNames([
        ...new Set(purchases.map(({ student_id }) => student_id)),
      ]),
    ]);
    const names = new Map(users.map(({ id, name }) => [id, name]));
    return rows.map((row) => ({
      ...row,
      student: { id: row.student_id, name: names.get(row.student_id) ?? null },
    }));
  }

  private async addSold(rows: PurchaseWithRequests[]): Promise<MyPurchase[]> {
    const soldAs = await this.courses.loadSold(rows);
    return rows.map((row) => ({ ...row, ...soldAs(row) }));
  }

  private async resume(purchase: Purchase): Promise<Purchase> {
    if (purchase.status === PurchaseStatus.completed) {
      throw new AppException(ErrorCode.COURSE_ALREADY_OWNED);
    }
    return purchase.price_cents === 0
      ? this.confirmPayment(purchase.id)
      : purchase;
  }

  /**
   * The course may have left the catalogue since it was read. Asked after the purchase is
   * saved, so that a return to draft sees it or is seen here (design doc 14).
   */
  private async assertStillForSale({ id, course_id }: Purchase): Promise<void> {
    try {
      if (!(await this.courses.isPublished(course_id))) {
        throw new AppException(ErrorCode.COURSE_NOT_FOR_SALE);
      }
    } catch (error) {
      await this.purchasesRepository.removePending(id);
      throw error;
    }
  }

  /** The price and the split of a new purchase, fixed from here on. */
  private async price(
    studentId: string,
    courseId: string,
  ): Promise<NewPurchase> {
    const facts = await this.courses.findSaleFacts(courseId, studentId);
    if (facts.can_watch) {
      throw new AppException(ErrorCode.COURSE_ALREADY_OWNED);
    }
    if (facts.status !== CourseStatus.published || facts.price_cents === null) {
      throw new AppException(ErrorCode.COURSE_NOT_FOR_SALE);
    }

    const fees = await this.fees.find();
    const is_academy = facts.academy_id !== null;
    const sale = {
      price_cents: facts.price_cents,
      platform_fee_percent: is_academy ? fees.academy : fees.teacher,
      teacher_share_percent: await this.findShare(facts),
    };
    return {
      ...sale,
      ...splitPrice({ ...sale, is_academy }),
      student_id: studentId,
      course_id: courseId,
      course_title: facts.title,
      author_id: facts.author_id,
      academy_id: facts.academy_id,
      expires_at: new Date(Date.now() + PENDING_PURCHASE_TTL_MS),
    };
  }

  private findShare({
    academy_id,
    author_id,
  }: SaleFacts): Promise<number | null> {
    return academy_id && author_id
      ? this.academies.findProfitShare(academy_id, author_id)
      : Promise.resolve(null);
  }
}
