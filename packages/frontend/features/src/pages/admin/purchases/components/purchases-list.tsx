"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { useListStaffPurchases } from "../../../../api/hooks/purchases/list-staff-purchases-hook";
import { CourseCell } from "../../../../components/course-table/course-cell";
import { PagedTable } from "../../../../components/data-table/paged-table";
import type { Column } from "../../../../components/data-table/types";
import { PurchaseStatusBadge } from "../../../../components/purchase-status";
import { useDateLabel } from "../../../../hooks/use-date-label";
import { usePriceLabel } from "../../../../hooks/use-price-label";
import { useStudentLabel } from "../../../../hooks/use-student-label";
import type {
  ListStaffPurchasesQuery,
  StaffPurchase,
} from "../../../../types/api/admin-purchases";
import { PurchaseDrawer } from "./purchase-drawer";

export function PurchasesList({ query }: { query: ListStaffPurchasesQuery }) {
  const t = useTranslations("admin.purchases");
  const { date } = useDateLabel();
  const priceLabel = usePriceLabel();
  const studentLabel = useStudentLabel();
  const list = useListStaffPurchases(query);
  const [openId, setOpenId] = useState<string>();
  const isFiltered = !!(query.search || query.status || query.created_from);
  const reference = (number: number) =>
    t("reference", { number: String(number) });

  const columns: Column<StaffPurchase>[] = [
    {
      id: "course",
      title: t("columns.course"),
      render: ({ thumbnail, course_title, number }) => (
        <CourseCell
          thumbnail={thumbnail}
          title={course_title}
          subtitle={<bdi>{reference(number)}</bdi>}
        />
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
      render: ({ created_at }) => date(created_at),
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
      render: ({ status, refund_status }) => (
        <PurchaseStatusBadge
          status={status}
          refundStatus={refund_status}
          completedLabel={t("paid")}
        />
      ),
    },
    {
      id: "actions",
      title: t("columns.actions"),
      isTitleHidden: true,
      className: "text-end",
      render: ({ id, number }) => (
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={t("viewNamed", { number: reference(number) })}
          onPress={() => setOpenId(id)}
        >
          <ChevronRight aria-hidden className="rtl:rotate-180" />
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
        emptyState={isFiltered ? t("noMatch") : t("empty")}
      />
      {openId && (
        <PurchaseDrawer id={openId} onClose={() => setOpenId(undefined)} />
      )}
    </>
  );
}
