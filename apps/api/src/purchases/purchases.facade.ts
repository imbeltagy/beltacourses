import { Injectable } from '@nestjs/common';
import { SalesRepository } from './modules/sales/sales.repository';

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
}
