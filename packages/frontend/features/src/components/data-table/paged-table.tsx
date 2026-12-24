"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import type { Paginated } from "../../types/api/common";
import { errorCode } from "../../utils/action-error";
import { localizeError, type ErrorFallback } from "../../utils/localize-error";
import { TablePagination } from "../table-pagination";
import { DataTable } from ".";
import type { Column } from "./types";

/** One page of a list. The header stays while the body says why there are no rows. */
export function PagedTable<TRow extends { id: string }>({
  label,
  columns,
  list: { data, error },
  errorFallback,
  emptyState,
}: {
  label: string;
  columns: Column<TRow>[];
  list: { data: Paginated<TRow> | undefined; error: Error | null };
  errorFallback: ErrorFallback;
  emptyState: React.ReactNode;
}) {
  const tErrors = useTranslations("errors");
  const code = errorCode(error);

  if (code) {
    return (
      <DataTable
        label={label}
        columns={columns}
        rows={[]}
        emptyState={
          <ErrorAlert message={localizeError(tErrors, code, errorFallback)} />
        }
      />
    );
  }
  if (!data) return <Skeleton className="h-64 w-full" />;

  return (
    <>
      <DataTable
        label={label}
        columns={columns}
        rows={data.data}
        emptyState={emptyState}
      />
      <TablePagination
        page={data.meta.page}
        limit={data.meta.limit}
        total={data.meta.total}
      />
    </>
  );
}
