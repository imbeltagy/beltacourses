"use client";

import { useTranslations } from "next-intl";
import { Alert, Skeleton } from "@repo/frontend/ui";
import { useListUsers } from "../../../../api/hooks/users/list-users-hook";
import { TablePagination } from "../../../../components/table-pagination";
import { DEFAULT_PAGE_SIZE } from "../../../../types/api/common";
import type { Role } from "../../../../types/api/users";
import { errorCode } from "../../../../utils/action-error";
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
  const { data, error: queryError } = useListUsers({
    page,
    limit: DEFAULT_PAGE_SIZE,
    search,
    role,
  });
  const error = errorCode(queryError);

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
