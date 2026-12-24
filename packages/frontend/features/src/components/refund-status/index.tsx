import { useTranslations } from "next-intl";
import { StatusBadge } from "@repo/frontend/ui";
import type { RefundStatus } from "../../types/api/admin-purchases";

const VARIANTS = {
  pending: "soft-warning",
  approved: "default",
  rejected: "soft-danger",
} as const;

export function RefundStatusBadge({ status }: { status: RefundStatus }) {
  const t = useTranslations("admin.refunds.status");

  return <StatusBadge variant={VARIANTS[status]}>{t(status)}</StatusBadge>;
}
