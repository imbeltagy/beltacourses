"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CircleCheck } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { useListRefundRequests } from "../../../../api/hooks/refunds/list-refund-requests-hook";
import { CourseCell } from "../../../../components/course-table/course-cell";
import { PagedTable } from "../../../../components/data-table/paged-table";
import type { Column } from "../../../../components/data-table/types";
import { RefundStatusBadge } from "../../../../components/refund-status";
import { useCan } from "../../../../hooks/use-can";
import { useDateLabel } from "../../../../hooks/use-date-label";
import { usePriceLabel } from "../../../../hooks/use-price-label";
import { useStudentLabel } from "../../../../hooks/use-student-label";
import type { StaffRefundRequest } from "../../../../types/api/admin-purchases";
import type { RefundTabQuery } from "../types";
import { RefundDrawer } from "./refund-drawer";

export function RefundsList({ query }: { query: RefundTabQuery }) {
  const t = useTranslations("admin.refunds");
  const tColumns = useTranslations("admin.purchases.columns");
  const { date } = useDateLabel();
  const priceLabel = usePriceLabel();
  const studentLabel = useStudentLabel();
  const can = useCan();
  const list = useListRefundRequests(query);
  const [openId, setOpenId] = useState<string>();

  const columns: Column<StaffRefundRequest>[] = [
    {
      id: "course",
      title: tColumns("course"),
      render: ({ purchase, reason }) => (
        <CourseCell
          thumbnail={purchase.thumbnail}
          title={purchase.course_title}
          subtitle={
            <span className="block max-w-64 truncate">
              {t("quoted", { reason })}
            </span>
          }
        />
      ),
    },
    {
      id: "student",
      title: tColumns("student"),
      render: ({ student }) => studentLabel(student),
    },
    {
      id: "requested",
      title: t("requested"),
      className: "text-muted whitespace-nowrap",
      render: ({ created_at }) => date(created_at),
    },
    {
      id: "amount",
      title: tColumns("amount"),
      className: "whitespace-nowrap",
      render: ({ purchase }) => priceLabel(purchase.price_cents),
    },
    {
      id: "status",
      title: tColumns("status"),
      render: ({ status }) => <RefundStatusBadge status={status} />,
    },
    {
      id: "actions",
      title: tColumns("actions"),
      isTitleHidden: true,
      className: "text-end",
      render: ({ id, status, student, purchase }) => {
        const action =
          status === "pending" && can("refunds:decide") ? "review" : "view";

        return (
          <Button
            size="sm"
            variant="outline"
            aria-label={t(`${action}Named`, {
              student: studentLabel(student),
              course: purchase.course_title,
            })}
            onPress={() => setOpenId(id)}
          >
            {t(action)}
          </Button>
        );
      },
    },
  ];

  return (
    <>
      <PagedTable
        label={t("title")}
        columns={columns}
        list={list}
        errorFallback="listRefundRequests"
        emptyState={
          query.status === "pending" ? (
            <NothingToReview />
          ) : (
            t(query.status === "approved" ? "emptyApproved" : "emptyRejected")
          )
        }
      />
      {openId && (
        <RefundDrawer id={openId} onClose={() => setOpenId(undefined)} />
      )}
    </>
  );
}

function NothingToReview() {
  const t = useTranslations("admin.refunds");

  return (
    <div className="flex flex-col items-center gap-2">
      <CircleCheck aria-hidden className="size-6" />
      <p className="text-foreground text-base font-semibold">
        {t("emptyTitle")}
      </p>
      <p>{t("emptyBody")}</p>
    </div>
  );
}
