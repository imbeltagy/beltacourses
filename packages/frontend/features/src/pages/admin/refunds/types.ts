import type { ListRefundRequestsQuery } from "../../../types/api/admin-purchases";
import type { RefundStatus } from "../../../types/api/purchases";

/** Each tab is one status, so there is always one. */
export type RefundTabQuery = ListRefundRequestsQuery & { status: RefundStatus };
