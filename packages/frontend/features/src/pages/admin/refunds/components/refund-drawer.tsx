"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Alert, Button, Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { useGetRefundRequest } from "../../../../api/hooks/refunds/get-refund-request-hook";
import { DetailsDrawer } from "../../../../components/details-drawer";
import { DetailRow } from "../../../../components/details-drawer/detail-row";
import { PurchaseSplit } from "../../../../components/purchase-split";
import { RefundStatusBadge } from "../../../../components/refund-status";
import { DATE_FORMAT } from "../../../../configs/formats";
import { useCan } from "../../../../hooks/use-can";
import { usePriceLabel } from "../../../../hooks/use-price-label";
import { useStudentLabel } from "../../../../hooks/use-student-label";
import type { StaffRefundRequestDetails } from "../../../../types/api/admin-purchases";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { ApproveDialog } from "./approve-dialog";
import { RejectDialog } from "./reject-dialog";

export function RefundDrawer({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const t = useTranslations("admin.refunds");
  const tErrors = useTranslations("errors");
  const priceLabel = usePriceLabel();
  const can = useCan();
  const { data, error } = useGetRefundRequest(id);
  const [dialog, setDialog] = useState<"approve" | "reject">();
  const code = errorCode(error);
  const canDecide = data?.status === "pending" && can("refunds:decide");

  return (
    <DetailsDrawer
      title={t("request")}
      description={
        data &&
        `${data.purchase.course_title} · ${priceLabel(data.purchase.price_cents)}`
      }
      onClose={onClose}
      footer={
        canDecide && (
          <>
            <Button variant="outline" onPress={() => setDialog("reject")}>
              {t("reject")}
            </Button>
            <Button onPress={() => setDialog("approve")}>{t("approve")}</Button>
          </>
        )
      }
    >
      {code ? (
        <ErrorAlert
          message={localizeError(tErrors, code, "getRefundRequest")}
        />
      ) : data ? (
        <RequestSummary request={data} />
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
      {canDecide && dialog === "approve" && (
        <ApproveDialog
          request={data}
          onDecided={onClose}
          onClose={() => setDialog(undefined)}
        />
      )}
      {canDecide && dialog === "reject" && (
        <RejectDialog
          request={data}
          onDecided={onClose}
          onClose={() => setDialog(undefined)}
        />
      )}
    </DetailsDrawer>
  );
}

function RequestSummary({ request }: { request: StaffRefundRequestDetails }) {
  const t = useTranslations("admin.refunds");
  const tColumns = useTranslations("admin.purchases.columns");
  const format = useFormatter();
  const studentLabel = useStudentLabel();
  const { purchase, status } = request;
  const date = (value: string) => format.dateTime(new Date(value), DATE_FORMAT);

  return (
    <>
      <div>
        <RefundStatusBadge status={status} />
      </div>
      <dl className="flex flex-col gap-2">
        <DetailRow label={tColumns("student")}>
          {studentLabel(request.student)}
        </DetailRow>
        <DetailRow label={t("bought")}>
          {date(purchase.completed_at ?? purchase.created_at)}
        </DetailRow>
        <DetailRow label={t("requested")}>{date(request.created_at)}</DetailRow>
        {request.decided_at && (
          <DetailRow label={t("decided")}>{date(request.decided_at)}</DetailRow>
        )}
        <DetailRow label={t("progress")}>
          {t("percentComplete", { percent: request.progress_percent })}
        </DetailRow>
      </dl>
      <Reason label={t("reason")} text={request.reason} />
      {request.decision_reason && (
        <Reason label={t("decisionReason")} text={request.decision_reason} />
      )}
      <PurchaseSplit purchase={purchase} />
      {status === "pending" && (
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{t("accessTitle")}</Alert.Title>
            <Alert.Description>{t("accessBody")}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
    </>
  );
}

function Reason({ label, text }: { label: string; text: string }) {
  return (
    <div className="bg-surface-secondary rounded-2xl border p-4">
      <h3 className="text-muted">{label}</h3>
      <p className="mt-1 wrap-anywhere whitespace-pre-line">{text}</p>
    </div>
  );
}
