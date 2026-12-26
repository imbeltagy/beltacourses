"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Pagination, Select } from "@repo/frontend/ui";
import { useQueryState } from "../../hooks/use-query-state";
import { PAGE_SIZES } from "../../types/api/common";

export function TablePagination({
  page,
  limit,
  total,
}: {
  page: number;
  limit: number;
  total: number;
}) {
  const t = useTranslations("table");
  const { setQuery, pending } = useQueryState();

  const pageCount = Math.max(1, Math.ceil(total / limit));
  const first = total === 0 ? 0 : (page - 1) * limit + 1;
  const last = Math.min(page * limit, total);

  // Removing the last row of the last page leaves the URL past the end.
  useEffect(() => {
    if (page > pageCount) setQuery({ page: pageCount });
  }, [page, pageCount, setQuery]);

  return (
    <Pagination className="flex-wrap gap-3 pt-4 in-[.table-card]:border-t in-[.table-card]:p-4">
      <Pagination.Summary>
        <span aria-live="polite">
          {total === 0 ? t("noResults") : t("showing", { first, last, total })}
        </span>
      </Pagination.Summary>

      <Pagination.Content className="flex-wrap items-center gap-2">
        <Pagination.Item className="flex items-center gap-2">
          <span className="text-muted text-sm" aria-hidden="true">
            {t("rowsPerPage")}
          </span>
          <Select
            className="w-20"
            aria-label={t("rowsPerPage")}
            options={PAGE_SIZES}
            identifier={String}
            value={limit}
            onSelect={(size) => setQuery({ limit: size })}
            renderListItem={String}
            renderLabel={String}
          />
        </Pagination.Item>
        <Pagination.Item>
          <span className="text-muted text-sm">
            {t("pageOf", { page, pageCount })}
          </span>
        </Pagination.Item>
        <Pagination.Item className="flex items-center gap-2">
          <Pagination.Previous
            aria-label={t("previous")}
            isDisabled={pending || page <= 1}
            onPress={() => setQuery({ page: page - 1 })}
          >
            <Pagination.PreviousIcon className="rtl:rotate-180" />
          </Pagination.Previous>
          <Pagination.Next
            aria-label={t("next")}
            isDisabled={pending || page >= pageCount}
            onPress={() => setQuery({ page: page + 1 })}
          >
            <Pagination.NextIcon className="rtl:rotate-180" />
          </Pagination.Next>
        </Pagination.Item>
      </Pagination.Content>
    </Pagination>
  );
}
