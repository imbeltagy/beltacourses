import { PurchaseStatus, type Prisma } from '../prisma/generated/client';

/** An expired pending purchase is marked when it is met: on "Buy", or when it is read. */
export async function expireDuePurchases(
  client: Prisma.TransactionClient,
  where: Prisma.PurchaseWhereInput = {},
): Promise<void> {
  await client.purchase.updateMany({
    where: {
      ...where,
      status: PurchaseStatus.pending,
      expires_at: { lte: new Date() },
    },
    data: { status: PurchaseStatus.expired },
  });
}
