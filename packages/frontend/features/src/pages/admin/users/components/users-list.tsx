"use client";

import { useTranslations } from "next-intl";
import { Alert, Skeleton } from "@repo/frontend/ui";
import { listUsersAction } from "../../../../api/actions/users/list-users-action";
import { TablePagination } from "../../../../components/table-pagination";
import { useApi } from "../../../../hooks/use-api";
import { DEFAULT_PAGE_SIZE } from "../../../../types/api/common";
import type { Role } from "../../../../types/api/users";
import { localizeError } from "../../../../utils/localize-error";
import { UsersTable } from "./users-table";

export function UsersList({
  page,
  search,
  role,
}: {
  page: number;
  search?: string;
  role?: Role;
}) {
  const tErrors = useTranslations("errors");
  const { data, error } = useApi(
    () => listUsersAction({ page, limit: DEFAULT_PAGE_SIZE, search, role }),
    [page, search, role],
  );

  if (error) {
    return (
      <Alert status="danger">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>
            {localizeError(tErrors, error, "listUsers")}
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
      <UsersTable users={data.data} />
      <TablePagination
        page={data.meta.page}
        limit={data.meta.limit}
        total={data.meta.total}
      />
    </>
  );
}
