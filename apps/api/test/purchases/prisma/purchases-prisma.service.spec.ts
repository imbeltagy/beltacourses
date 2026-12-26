import { PurchasesPrismaService } from '../../../src/purchases/prisma/purchases-prisma.service';

jest.mock(
  '../../../src/purchases/prisma/purchases-prisma.constants',
  () => ({}),
);

describe('PurchasesPrismaService', () => {
  it('fails the start without its own url', () => {
    expect(() => new PurchasesPrismaService()).toThrow(
      'PURCHASES_DATABASE_URL',
    );
  });
});
