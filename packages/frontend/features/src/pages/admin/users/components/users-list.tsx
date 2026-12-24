"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { useListUsers } from "../../../../api/hooks/users/list-users-hook";
import { TablePagination } from "../../../../components/table-pagination";
import type { Role } from "../../../../types/api/users";
import { errorCode } from "../../../../utils/action-error";
import type { ListState } from "../../../../utils/list-query";
import { localizeError } from "../../../../utils/localize-error";
import { UsersTable } from "./users-table";

export function UsersList({
  page,
  limit,
  search,
  role,
  academyId,
}: ListState & { role?: Role; academyId?: string }) {
  const tErrors = useTranslations("errors");
  const { data, error: queryError } = useListUsers({
    page,
    limit,
    search,
    role,
    academy_id: academyId,
  });
  const error = errorCode(queryError);

  if (error) {
    return <ErrorAlert message={localizeError(tErrors, error, "listUsers")} />;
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
