import type { NamedRef } from "./courses";
import type {
  ListPurchasesQuery,
  MyPurchase,
  PurchaseDetails,
  RefundRequest,
  RefundStatus,
} from "./purchases";
import type { Paginated, PaginationQuery } from "./common";

/** How the sale was divided, stored when it was made. */
type SaleSplit = {
  platform_fee_percent: number;
  /** `null` when the sale has no teacher and academy to divide it between. */
  teacher_share_percent: number | null;
  platform_cents: number;
  teacher_cents: number;
  academy_cents: number;
};

export type StaffPurchase = MyPurchase & SaleSplit & { student: NamedRef };

export type StaffPurchaseDetails = StaffPurchase &
  Pick<PurchaseDetails, "refund_requests">;

export type StaffRefundRequest = RefundRequest & {
  student: NamedRef;
  purchase: MyPurchase;
};

export type StaffRefundRequestDetails = RefundRequest & {
  student: NamedRef;
  progress_percent: number;
  purchase: StaffPurchase;
};

export type ListStaffPurchasesQuery = ListPurchasesQuery & {
  /** Days in UTC, as the dates are shown. The last one is included. */
  created_from?: string;
  created_to?: string;
};
export type ListStaffPurchasesResponse = Paginated<StaffPurchase>;

export type ListRefundRequestsQuery = PaginationQuery & {
  status?: RefundStatus;
};
export type ListRefundRequestsResponse = Paginated<StaffRefundRequest>;
