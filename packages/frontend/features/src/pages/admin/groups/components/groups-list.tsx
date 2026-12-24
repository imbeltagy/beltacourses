"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { useListGroups } from "../../../../api/hooks/groups/list-groups-hook";
import { TablePagination } from "../../../../components/table-pagination";
import { errorCode } from "../../../../utils/action-error";
import type { ListState } from "../../../../utils/list-query";
import { localizeError } from "../../../../utils/localize-error";
import { GroupsTable } from "./groups-table";

export function GroupsList({ page, limit, search }: ListState) {
  const tErrors = useTranslations("errors");
  const { data, error: queryError } = useListGroups({
    page,
    limit,
    search,
  });
  const error = errorCode(queryError);

  if (error) {
    return <ErrorAlert message={localizeError(tErrors, error, "listGroups")} />;
  }

  if (!data) {
    return <Skeleton className="h-64 w-full" />;
  }

  return (
    <>
      <GroupsTable groups={data.data} />
      <TablePagination
        page={data.meta.page}
        limit={data.meta.limit}
        total={data.meta.total}
      />
    </>
  );
}
