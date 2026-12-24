"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";
import { useListStaffPurchases } from "../../../../api/hooks/purchases/list-staff-purchases-hook";
import { PagedTable } from "../../../../components/data-table/paged-table";
import type { Column } from "../../../../components/data-table/types";
import { DATE_FORMAT } from "../../../../configs/formats";
import { usePriceLabel } from "../../../../hooks/use-price-label";
import { useStudentLabel } from "../../../../hooks/use-student-label";
import type {
  ListStaffPurchasesQuery,
  StaffPurchase,
} from "../../../../types/api/admin-purchases";
import { PurchaseDrawer } from "./purchase-drawer";
import { PurchaseStatusBadge } from "./purchase-status-badge";

export function PurchasesList({ query }: { query: ListStaffPurchasesQuery }) {
  const t = useTranslations("admin.purchases");
  const format = useFormatter();
  const priceLabel = usePriceLabel();
  const studentLabel = useStudentLabel();
  const list = useListStaffPurchases(query);
  const [openId, setOpenId] = useState<string>();
  const reference = (number: number) =>
    t("reference", { number: String(number) });

  const columns: Column<StaffPurchase>[] = [
    {
      id: "course",
      title: t("columns.course"),
      render: ({ course_title, number }) => (
        <span className="block min-w-40 wrap-anywhere">
          <span className="block font-medium">{course_title}</span>
          <bdi className="text-muted block text-xs">{reference(number)}</bdi>
        </span>
      ),
    },
    {
      id: "student",
      title: t("columns.student"),
      render: ({ student }) => studentLabel(student),
    },
    {
      id: "date",
      title: t("columns.date"),
      className: "text-muted whitespace-nowrap",
      render: ({ created_at }) =>
        format.dateTime(new Date(created_at), DATE_FORMAT),
    },
    {
      id: "amount",
      title: t("columns.amount"),
      className: "whitespace-nowrap",
      render: ({ price_cents }) => priceLabel(price_cents),
    },
    {
      id: "status",
      title: t("columns.status"),
      render: ({ status }) => <PurchaseStatusBadge status={status} />,
    },
    {
      id: "actions",
      title: t("columns.actions"),
      isTitleHidden: true,
      className: "text-end",
      render: ({ id, number }) => (
        <Button
          size="sm"
          variant="outline"
          aria-label={t("viewNamed", { number: reference(number) })}
          onPress={() => setOpenId(id)}
        >
          {t("view")}
        </Button>
      ),
    },
  ];

  return (
    <>
      <PagedTable
        label={t("title")}
        columns={columns}
        list={list}
        errorFallback="listStaffPurchases"
        emptyState={query.search || query.status ? t("noMatch") : t("empty")}
      />
      {openId && (
        <PurchaseDrawer id={openId} onClose={() => setOpenId(undefined)} />
      )}
    </>
  );
}
