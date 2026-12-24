import { useTranslations } from "next-intl";
import { StatusBadge } from "@repo/frontend/ui";
import type { PurchaseStatus } from "../../../../types/api/purchases";

const VARIANTS = {
  pending: "soft-warning",
  completed: "default",
  expired: "outline",
  refunded: "secondary",
} as const;

export function PurchaseStatusBadge({ status }: { status: PurchaseStatus }) {
  const t = useTranslations("admin.purchases.status");

  return <StatusBadge variant={VARIANTS[status]}>{t(status)}</StatusBadge>;
}
