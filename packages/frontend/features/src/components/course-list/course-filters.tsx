"use client";

import { useTranslations } from "next-intl";
import { COURSE_STATUSES } from "../../types/api/courses";
import { TableFilter } from "../table-filter";
import { TableSearch } from "../table-search";

export function CourseFilters({ children }: { children?: React.ReactNode }) {
  const t = useTranslations("courses");

  return (
    <div className="flex w-full flex-col gap-3 pb-4 in-[.table-card]:pb-0 sm:flex-row sm:flex-wrap sm:items-center">
      <TableSearch
        placeholder={t("list.searchPlaceholder")}
        label={t("list.searchLabel")}
      />
      <TableFilter
        name="status"
        label={t("list.filterByStatus")}
        allLabel={t("list.allStatuses")}
        options={COURSE_STATUSES.map((id) => ({
          id,
          label: t(`status.${id}`),
        }))}
      />
      {children}
    </div>
  );
}
