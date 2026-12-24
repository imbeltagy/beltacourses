import type { PaginationQuery } from "./common";
import type { FileLink, NamedRef } from "./courses";

export const PURCHASE_STATUSES = [
  "pending",
  "completed",
  "expired",
  "refunded",
] as const;
export type PurchaseStatus = (typeof PURCHASE_STATUSES)[number];

export type Purchase = {
  id: string;
  number: number;
  course_id: string;
  course_title: string;
  status: PurchaseStatus;
  price_cents: number;
  /** Until then the price is reserved. */
  expires_at: string;
  created_at: string;
  completed_at: string | null;
  refunded_at: string | null;
};

export const REFUND_STATUSES = ["pending", "approved", "rejected"] as const;
export type RefundStatus = (typeof REFUND_STATUSES)[number];

/** A purchase as its buyer lists it. */
export type MyPurchase = Purchase & {
  thumbnail: FileLink | null;
  author: NamedRef | null;
  academy: NamedRef | null;
  /** Of the latest refund request. */
  refund_status: RefundStatus | null;
};

export type RefundRequest = {
  id: string;
  reason: string;
  status: RefundStatus;
  decision_reason: string | null;
  created_at: string;
  decided_at: string | null;
};

export type PurchaseDetails = MyPurchase & {
  /** Newest first. */
  refund_requests: RefundRequest[];
};

export type ListPurchasesQuery = PaginationQuery & {
  /** A course title, or a purchase number such as `BC-7` or `7`. */
  search?: string;
  status?: PurchaseStatus;
};
