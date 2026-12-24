"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { useGetMyPurchase } from "../../../../api/hooks/purchases/get-my-purchase-hook";
import { DetailsDrawer } from "../../../../components/details-drawer";
import { useRefetchAt } from "../../../../hooks/use-refetch-at";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { PurchaseSummary } from "./purchase-summary";

export function PurchaseDrawer({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const t = useTranslations("purchases");
  const tErrors = useTranslations("errors");
  const { data, error, refetch } = useGetMyPurchase(id);
  const code = errorCode(error);
  useRefetchAt(
    data?.status === "pending" ? data.expires_at : undefined,
    refetch,
  );

  return (
    <DetailsDrawer title={data?.course_title ?? t("details")} onClose={onClose}>
      {data ? (
        <PurchaseSummary purchase={data} />
      ) : code ? (
        <ErrorAlert message={localizeError(tErrors, code, "getPurchase")} />
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
    </DetailsDrawer>
  );
}
