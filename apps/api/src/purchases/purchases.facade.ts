import { Injectable } from '@nestjs/common';
import { SalesRepository } from './modules/sales/sales.repository';
import type { PaidPurchase } from './types/purchases.types';

/**
 * The only class other modules use. It is provided by `SalesModule`, which needs no other
 * module, so that courses can ask it while purchases asks courses.
 */
@Injectable()
export class PurchasesFacade {
  constructor(private readonly sales: SalesRepository) {}

  hasSales(courseId: string): Promise<boolean> {
    return this.sales.hasSales(courseId);
  }

  /** The last completed or refunded purchase of a course by one student. */
  findLastPaid(
    studentId: string,
    courseId: string,
  ): Promise<PaidPurchase | null> {
    return this.sales.findLastPaid(studentId, courseId);
  }
}
