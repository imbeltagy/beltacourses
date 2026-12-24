import type { SalesRepository } from '../../../../src/purchases/modules/sales/sales.repository';
import { PurchasesFacade } from '../../../../src/purchases/purchases.facade';

describe('PurchasesFacade', () => {
  it('asks whether the course has sales', async () => {
    const sales = { hasSales: jest.fn().mockResolvedValue(true) };
    const facade = new PurchasesFacade(sales as unknown as SalesRepository);

    await expect(facade.hasSales('course-1')).resolves.toBe(true);
    expect(sales.hasSales).toHaveBeenCalledWith('course-1');
  });

  it('gives the last purchase that went through', async () => {
    const paid = { id: 'purchase-1' };
    const sales = { findLastPaid: jest.fn().mockResolvedValue(paid) };
    const facade = new PurchasesFacade(sales as unknown as SalesRepository);

    await expect(facade.findLastPaid('user-1', 'course-1')).resolves.toBe(paid);
    expect(sales.findLastPaid).toHaveBeenCalledWith('user-1', 'course-1');
  });
});
