import type {
  ListRefundRequestsQuery,
  RefundStatus,
} from "../../../types/api/admin-purchases";

/** Each tab is one status, so there is always one. */
export type RefundTabQuery = ListRefundRequestsQuery & { status: RefundStatus };
