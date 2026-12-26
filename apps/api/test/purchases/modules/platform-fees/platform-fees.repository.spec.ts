import type { PurchasesPrismaService } from '../../../../src/purchases/prisma/purchases-prisma.service';
import { PlatformFeesRepository } from '../../../../src/purchases/modules/platform-fees/platform-fees.repository';

describe('PlatformFeesRepository', () => {
  it('saves every change in one transaction', async () => {
    const platformFee = { findMany: jest.fn(), update: jest.fn() };
    const $transaction = jest.fn();
    const repository = new PlatformFeesRepository({
      client: { platformFee, $transaction },
    } as unknown as PurchasesPrismaService);

    await repository.update([{ seller_type: 'academy', percent: 5 }]);

    expect(platformFee.update).toHaveBeenCalledWith({
      where: { seller_type: 'academy' },
      data: { percent: 5 },
    });
    expect($transaction).toHaveBeenCalledTimes(1);
  });
});
