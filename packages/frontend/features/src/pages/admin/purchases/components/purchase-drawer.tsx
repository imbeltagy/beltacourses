"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { useGetStaffPurchase } from "../../../../api/hooks/purchases/get-staff-purchase-hook";
import { DetailsDrawer } from "../../../../components/details-drawer";
import { DetailRow } from "../../../../components/details-drawer/detail-row";
import { PurchaseSplit } from "../../../../components/purchase-split";
import { RefundStatusBadge } from "../../../../components/refund-status";
import { DATE_FORMAT, DATE_TIME_FORMAT } from "../../../../configs/formats";
import { usePriceLabel } from "../../../../hooks/use-price-label";
import { useStudentLabel } from "../../../../hooks/use-student-label";
import type { StaffPurchaseDetails } from "../../../../types/api/admin-purchases";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { PurchaseStatusBadge } from "./purchase-status-badge";

export function PurchaseDrawer({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const t = useTranslations("admin.purchases");
  const tErrors = useTranslations("errors");
  const format = useFormatter();
  const { data, error } = useGetStaffPurchase(id);
  const code = errorCode(error);

  return (
    <DetailsDrawer
      title={t("purchase", {
        number: data ? t("reference", { number: String(data.number) }) : "",
      })}
      description={
        data && format.dateTime(new Date(data.created_at), DATE_TIME_FORMAT)
      }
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
  const format = useFormatter();
  const priceLabel = usePriceLabel();
  const studentLabel = useStudentLabel();
  const date = (value: string) =>
    format.dateTime(new Date(value), DATE_TIME_FORMAT);

  return (
    <>
      <div>
        <PurchaseStatusBadge status={purchase.status} />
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
            {date(purchase.expires_at)}
          </DetailRow>
        )}
        {purchase.completed_at && (
          <DetailRow label={t("paidOn")}>
            {date(purchase.completed_at)}
          </DetailRow>
        )}
        {purchase.refunded_at && (
          <DetailRow label={t("refundedOn")}>
            {date(purchase.refunded_at)}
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
                    {format.dateTime(new Date(request.created_at), DATE_FORMAT)}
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
