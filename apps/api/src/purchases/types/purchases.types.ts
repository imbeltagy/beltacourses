import type { Prisma, Purchase } from '@repo/db';

export type Split = {
  platform_cents: number;
  teacher_cents: number;
  academy_cents: number;
};

export type NewPurchase = Split &
  Pick<
    Purchase,
    | 'student_id'
    | 'course_id'
    | 'course_title'
    | 'author_id'
    | 'academy_id'
    | 'price_cents'
    | 'platform_fee_percent'
    | 'teacher_share_percent'
    | 'expires_at'
  >;

export const PURCHASE_INCLUDE = {
  refund_requests: { orderBy: { created_at: 'desc' } },
} as const satisfies Prisma.PurchaseInclude;

export type PurchaseWithRequests = Prisma.PurchaseGetPayload<{
  include: typeof PURCHASE_INCLUDE;
}>;

export const REFUND_REQUEST_INCLUDE = {
  purchase: true,
} as const satisfies Prisma.RefundRequestInclude;

export type RefundRequestWithPurchase = Prisma.RefundRequestGetPayload<{
  include: typeof REFUND_REQUEST_INCLUDE;
}>;

/** Staff see who bought. `null` when the account was deleted. */
export type WithStudent<T> = T & {
  student: { id: string; name: string | null };
};
