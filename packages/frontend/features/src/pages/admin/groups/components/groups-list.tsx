"use client";

import { useTranslations } from "next-intl";
import { Alert, Skeleton } from "@repo/frontend/ui";
import { useListGroups } from "../../../../api/hooks/groups/list-groups-hook";
import { TablePagination } from "../../../../components/table-pagination";
import { DEFAULT_PAGE_SIZE } from "../../../../types/api/common";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { GroupsTable } from "./groups-table";

export function GroupsList({
  page,
  search,
}: {
  page: number;
  search?: string;
}) {
  const tErrors = useTranslations("errors");
  const { data, error: queryError } = useListGroups({
    page,
    limit: DEFAULT_PAGE_SIZE,
    search,
  });
  const error = errorCode(queryError);

  if (error) {
    return (
      <Alert status="danger">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>
            {localizeError(tErrors, error, "listGroups")}
          </Alert.Title>
        </Alert.Content>
      </Alert>
    );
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
