"use client";

import { useTranslations } from "next-intl";
import { Button, buttonVariants, Table } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { PurchaseStatusBadge } from "../../../../components/purchase-status";
import { useDateLabel } from "../../../../hooks/use-date-label";
import { usePriceLabel } from "../../../../hooks/use-price-label";
import type { Purchase } from "../../../../types/api/purchases";

export function PurchasesTable({
  purchases,
  onOpen,
}: {
  purchases: Purchase[];
  onOpen: (id: string) => void;
}) {
  const t = useTranslations("purchases");
  const label = useDateLabel();
  const priceLabel = usePriceLabel();
  const subtitle = ({ status, expires_at }: Purchase) => {
    if (status === "pending") {
      return t("reservedUntil", { time: label.time(expires_at) });
    }

    return status === "expired" ? t("notPaidInTime") : null;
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
                  <span className="block min-w-40 font-medium wrap-anywhere">
                    {purchase.course_title}
                  </span>
                  <span className="text-muted block text-xs">
                    {subtitle(purchase)}
                  </span>
                </Table.Cell>
                <Table.Cell className="whitespace-nowrap">
                  {label.date(purchase.created_at)}
                </Table.Cell>
                <Table.Cell className="whitespace-nowrap">
                  {priceLabel(purchase.price_cents)}
                </Table.Cell>
                <Table.Cell>
                  <PurchaseStatusBadge status={purchase.status} />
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
