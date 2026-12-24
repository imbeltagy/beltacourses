"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Alert, Button, buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { PurchaseStatusBadge } from "../../../../components/purchase-status";
import { useByline } from "../../../../hooks/use-byline";
import { useDateLabel } from "../../../../hooks/use-date-label";
import { usePriceLabel } from "../../../../hooks/use-price-label";
import type { CatalogueCourse } from "../../../../types/api/catalogue";
import type { PurchaseDetails } from "../../../../types/api/purchases";
import { RefundDialog } from "./refund-dialog";

export function PurchaseSummary({
  purchase,
  course,
}: {
  purchase: PurchaseDetails;
  /** Missing while loading, and for a course that is not public any more. */
  course: CatalogueCourse | undefined;
}) {
  const t = useTranslations("purchases");
  const label = useDateLabel();
  const priceLabel = usePriceLabel();
  const byline = useByline();
  const { status, price_cents } = purchase;
  const rows = [
    [t("number"), t("reference", { number: String(purchase.number) })],
    [t("date"), label.dateTime(purchase.created_at)],
    ...(course ? [[t("soldBy"), byline(course)]] : []),
    [
      status === "completed" ? t("totalPaid") : t("amount"),
      priceLabel(price_cents),
    ],
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <PurchaseStatusBadge status={status} />
      </div>
      <dl className="flex flex-col gap-2 text-sm">
        {rows.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-3">
            <dt className="text-muted">{name}</dt>
            <dd className="text-end wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      {status === "pending" && (
        <>
          <p className="text-muted text-sm">
            {t("reservedUntil", { time: label.time(purchase.expires_at) })}
          </p>
          <Link
            href={`/purchases/${purchase.id}/checkout`}
            className={buttonVariants()}
          >
            {t("continuePayment")}
          </Link>
        </>
      )}
      {status === "completed" && (
        <Link
          href={`/courses/${purchase.course_id}`}
          className={buttonVariants()}
        >
          {t("openCourse")}
        </Link>
      )}
      {status === "expired" && (
        <>
          <p className="text-muted text-sm">{t("notPaidInTime")}</p>
          <Link
            href={`/courses/${purchase.course_id}`}
            className={buttonVariants({ variant: "outline" })}
          >
            {t("viewCourse")}
          </Link>
        </>
      )}
      <Refunds purchase={purchase} />
    </div>
  );
}

/** Where the refund of a purchase stands, and asking for one. A free course has none. */
function Refunds({ purchase }: { purchase: PurchaseDetails }) {
  const t = useTranslations("purchases");
  const label = useDateLabel();
  const [isAsking, setIsAsking] = useState(false);
  const [latest] = purchase.refund_requests;

  if (purchase.status === "refunded") {
    return (
      <Alert status="default">
        <Alert.Content>
          <Alert.Title>
            {t("refundedOn", {
              date: label.date(purchase.refunded_at ?? purchase.created_at),
            })}
          </Alert.Title>
          <Alert.Description>{t("refundedBody")}</Alert.Description>
        </Alert.Content>
      </Alert>
    );
  }
  if (purchase.status !== "completed" || purchase.price_cents === 0) {
    return null;
  }

  return (
    <div className="border-separator flex flex-col gap-3 border-t pt-4">
      {latest?.status === "pending" ? (
        <Alert status="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>
              {t("requested", { date: label.date(latest.created_at) })}
            </Alert.Title>
            <Alert.Description className="wrap-anywhere">
              {latest.reason}
            </Alert.Description>
          </Alert.Content>
        </Alert>
      ) : (
        <>
          {latest?.status === "rejected" && (
            <Alert status="danger">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>{t("rejected")}</Alert.Title>
                <Alert.Description className="wrap-anywhere">
                  {latest.decision_reason}
                </Alert.Description>
              </Alert.Content>
            </Alert>
          )}
          <div>
            <h3 className="text-sm font-semibold">{t("somethingWrong")}</h3>
            <p className="text-muted text-sm">{t("reviewedByPerson")}</p>
          </div>
          <Button
            variant="outline"
            className="self-start"
            onPress={() => setIsAsking(true)}
          >
            {latest ? t("askAgain") : t("requestRefund")}
          </Button>
        </>
      )}
      {isAsking && (
        <RefundDialog purchase={purchase} onClose={() => setIsAsking(false)} />
      )}
    </div>
  );
}
