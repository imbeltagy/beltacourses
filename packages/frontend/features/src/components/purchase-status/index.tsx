import { useTranslations } from "next-intl";
import { StatusBadge } from "@repo/frontend/ui";
import type { PurchaseStatus, RefundStatus } from "../../types/api/purchases";

const VARIANTS = {
  pending: "soft-warning",
  completed: "default",
  expired: "secondary",
  refunded: "secondary",
  refundRequested: "soft-warning",
  refundRejected: "soft-danger",
} as const;

export function PurchaseStatusBadge({
  status,
  refundStatus,
  completedLabel,
}: {
  status: PurchaseStatus;
  /** Of the latest refund request, which says more than "completed". */
  refundStatus: RefundStatus | null;
  /** Staff call it "Paid". */
  completedLabel?: string;
}) {
  const t = useTranslations("purchases.status");
  const shown = shownStatus(status, refundStatus);

  return (
    <StatusBadge variant={VARIANTS[shown]}>
      {shown === "completed" ? (completedLabel ?? t(shown)) : t(shown)}
    </StatusBadge>
  );
}

function shownStatus(
  status: PurchaseStatus,
  refundStatus: RefundStatus | null,
): keyof typeof VARIANTS {
  if (status !== "completed") return status;
  if (refundStatus === "pending") return "refundRequested";

  return refundStatus === "rejected" ? "refundRejected" : status;
}
