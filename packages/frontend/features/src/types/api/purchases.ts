import type { PaginationQuery } from "./common";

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

export type RefundRequest = {
  id: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  decision_reason: string | null;
  created_at: string;
  decided_at: string | null;
};

export type PurchaseDetails = Purchase & {
  /** Newest first. */
  refund_requests: RefundRequest[];
};

export type ListPurchasesQuery = PaginationQuery & {
  /** Matches the course title. */
  search?: string;
  status?: PurchaseStatus;
};
