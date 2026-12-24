import type { NamedRef } from "./courses";
import type {
  ListPurchasesQuery,
  Purchase,
  PurchaseDetails,
  RefundRequest,
} from "./purchases";
import type { Paginated, PaginationQuery } from "./common";

export const REFUND_STATUSES = ["pending", "approved", "rejected"] as const;
export type RefundStatus = (typeof REFUND_STATUSES)[number];

/** How the sale was divided, stored when it was made. */
type SaleSplit = {
  platform_fee_percent: number;
  /** `null` when the sale has no teacher and academy to divide it between. */
  teacher_share_percent: number | null;
  platform_cents: number;
  teacher_cents: number;
  academy_cents: number;
  author_id: string | null;
  academy_id: string | null;
};

export type StaffPurchase = Purchase & SaleSplit & { student: NamedRef };

export type StaffPurchaseDetails = StaffPurchase &
  Pick<PurchaseDetails, "refund_requests">;

export type StaffRefundRequest = RefundRequest & {
  student: NamedRef;
  purchase: Purchase;
};

export type StaffRefundRequestDetails = RefundRequest & {
  student: NamedRef;
  progress_percent: number;
  purchase: StaffPurchase;
};

export type ListStaffPurchasesQuery = ListPurchasesQuery;
export type ListStaffPurchasesResponse = Paginated<StaffPurchase>;

export type ListRefundRequestsQuery = PaginationQuery & {
  status?: RefundStatus;
};
export type ListRefundRequestsResponse = Paginated<StaffRefundRequest>;
