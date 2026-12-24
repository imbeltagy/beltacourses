import { useTranslations } from "next-intl";
import { StatusBadge } from "@repo/frontend/ui";
import type { PurchaseStatus } from "../../types/api/purchases";

const VARIANTS = {
  pending: "soft-warning",
  completed: "default",
  expired: "secondary",
  refunded: "secondary",
} as const;

export function PurchaseStatusBadge({ status }: { status: PurchaseStatus }) {
  const t = useTranslations("purchases.status");

  return <StatusBadge variant={VARIANTS[status]}>{t(status)}</StatusBadge>;
}
