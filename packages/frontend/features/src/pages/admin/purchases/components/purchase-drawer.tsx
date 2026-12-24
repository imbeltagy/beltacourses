"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { useGetStaffPurchase } from "../../../../api/hooks/purchases/get-staff-purchase-hook";
import { DetailsDrawer } from "../../../../components/details-drawer";
import { DetailRow } from "../../../../components/details-drawer/detail-row";
import { PurchaseSplit } from "../../../../components/purchase-split";
import { PurchaseStatusBadge } from "../../../../components/purchase-status";
import { RefundStatusBadge } from "../../../../components/refund-status";
import { useDateLabel } from "../../../../hooks/use-date-label";
import { usePriceLabel } from "../../../../hooks/use-price-label";
import { useStudentLabel } from "../../../../hooks/use-student-label";
import type { StaffPurchaseDetails } from "../../../../types/api/admin-purchases";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";

export function PurchaseDrawer({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const t = useTranslations("admin.purchases");
  const tErrors = useTranslations("errors");
  const { dateTime } = useDateLabel();
  const { data, error } = useGetStaffPurchase(id);
  const code = errorCode(error);

  return (
    <DetailsDrawer
      title={t("purchase", {
        number: data ? t("reference", { number: String(data.number) }) : "",
      })}
      description={data && dateTime(data.created_at)}
      onClose={onClose}
    >
      {code ? (
        <ErrorAlert
          message={localizeError(tErrors, code, "getStaffPurchase")}
        />
      ) : data ? (
        <PurchaseSummary purchase={data} />
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
    </DetailsDrawer>
  );
}

function PurchaseSummary({ purchase }: { purchase: StaffPurchaseDetails }) {
  const t = useTranslations("admin.purchases");
  const label = useDateLabel();
  const priceLabel = usePriceLabel();
  const studentLabel = useStudentLabel();

  return (
    <>
      <div>
        <PurchaseStatusBadge
          status={purchase.status}
          refundStatus={purchase.refund_status}
          completedLabel={t("paid")}
        />
      </div>
      <dl className="flex flex-col gap-2">
        <DetailRow label={t("columns.course")}>
          {purchase.course_title}
        </DetailRow>
        <DetailRow label={t("columns.student")}>
          {studentLabel(purchase.student)}
        </DetailRow>
        {purchase.status === "pending" && (
          <DetailRow label={t("reservedUntil")}>
            {label.dateTime(purchase.expires_at)}
          </DetailRow>
        )}
        {purchase.completed_at && (
          <DetailRow label={t("paidOn")}>
            {label.dateTime(purchase.completed_at)}
          </DetailRow>
        )}
        {purchase.refunded_at && (
          <DetailRow label={t("refundedOn")}>
            {label.dateTime(purchase.refunded_at)}
          </DetailRow>
        )}
        <div className="border-separator border-t pt-2">
          <DetailRow label={t("total")}>
            {priceLabel(purchase.price_cents)}
          </DetailRow>
        </div>
      </dl>
      <PurchaseSplit purchase={purchase} />
      {purchase.refund_requests.length > 0 && (
        <section className="border-separator flex flex-col gap-3 border-t pt-4">
          <h3 className="font-semibold">{t("refunds")}</h3>
          <ul className="flex flex-col gap-3">
            {purchase.refund_requests.map((request) => (
              <li key={request.id} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted">
                    {label.date(request.created_at)}
                  </span>
                  <RefundStatusBadge status={request.status} />
                </div>
                <p className="wrap-anywhere whitespace-pre-line">
                  {request.reason}
                </p>
                {request.decision_reason && (
                  <p className="text-muted wrap-anywhere whitespace-pre-line">
                    {request.decision_reason}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
