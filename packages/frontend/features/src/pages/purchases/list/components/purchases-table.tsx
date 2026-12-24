"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Button, buttonVariants, Table } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { PurchaseStatusBadge } from "../../../../components/purchase-status";
import { useByline } from "../../../../hooks/use-byline";
import { useDateLabel } from "../../../../hooks/use-date-label";
import { usePriceLabel } from "../../../../hooks/use-price-label";
import type { MyPurchase } from "../../../../types/api/purchases";

export function PurchasesTable({
  purchases,
  onOpen,
}: {
  purchases: MyPurchase[];
  onOpen: (id: string) => void;
}) {
  const t = useTranslations("purchases");
  const label = useDateLabel();
  const priceLabel = usePriceLabel();
  const byline = useByline();
  const subtitle = (purchase: MyPurchase) => {
    const { status, expires_at } = purchase;
    if (status === "pending") {
      return t("reservedUntil", { time: label.time(expires_at) });
    }

    return status === "expired" ? t("notPaidInTime") : byline(purchase);
  };

  return (
    <Table>
      <Table.ScrollContainer>
        <Table.Content aria-label={t("title")}>
          <Table.Header>
            <Table.Column id="course" isRowHeader>
              {t("course")}
            </Table.Column>
            <Table.Column id="date">{t("date")}</Table.Column>
            <Table.Column id="amount">{t("amount")}</Table.Column>
            <Table.Column id="status">{t("statusColumn")}</Table.Column>
            <Table.Column id="actions">
              <span className="sr-only">{t("actions")}</span>
            </Table.Column>
          </Table.Header>
          <Table.Body>
            {purchases.map((purchase) => (
              <Table.Row key={purchase.id} id={purchase.id}>
                <Table.Cell>
                  <div className="flex items-center gap-3">
                    {purchase.thumbnail && (
                      <Image
                        unoptimized
                        width={72}
                        height={44}
                        src={purchase.thumbnail.url}
                        alt=""
                        className="h-11 w-18 shrink-0 rounded-lg object-cover"
                      />
                    )}
                    <div className="min-w-40">
                      <p className="font-medium wrap-anywhere">
                        {purchase.course_title}
                      </p>
                      <p className="text-muted text-xs wrap-anywhere">
                        {subtitle(purchase)}
                      </p>
                    </div>
                  </div>
                </Table.Cell>
                <Table.Cell className="whitespace-nowrap">
                  {label.date(purchase.created_at)}
                </Table.Cell>
                <Table.Cell className="whitespace-nowrap">
                  {priceLabel(purchase.price_cents)}
                </Table.Cell>
                <Table.Cell>
                  <PurchaseStatusBadge
                    status={purchase.status}
                    refundStatus={purchase.refund_status}
                  />
                </Table.Cell>
                <Table.Cell>
                  <div className="flex items-center justify-end gap-2">
                    {purchase.status === "pending" && (
                      <Link
                        href={`/purchases/${purchase.id}/checkout`}
                        className={buttonVariants({ size: "sm" })}
                      >
                        {t("continuePayment")}
                      </Link>
                    )}
                    {purchase.status === "expired" && (
                      <Link
                        href={`/courses/${purchase.course_id}`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        {t("viewCourse")}
                      </Link>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={t("viewNamed", {
                        title: purchase.course_title,
                      })}
                      onPress={() => onOpen(purchase.id)}
                    >
                      {t("view")}
                    </Button>
                  </div>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}
