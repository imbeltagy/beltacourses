"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { useListAcademies } from "../../../../api/hooks/academies/list-academies-hook";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { TableEmpty } from "../../../../components/table-empty";
import { TablePagination } from "../../../../components/table-pagination";
import { errorCode } from "../../../../utils/action-error";
import type { ListState } from "../../../../utils/list-query";
import { localizeError } from "../../../../utils/localize-error";
import { AcademiesTable } from "./academies-table";

export function AcademiesList({ page, limit, search }: ListState) {
  const t = useTranslations("admin.academies");
  const tErrors = useTranslations("errors");
  const { data, error } = useListAcademies({ page, limit, search });
  const code = errorCode(error);

  if (code) {
    return (
      <ErrorAlert message={localizeError(tErrors, code, "listAcademies")} />
    );
  }
  if (!data) return <Skeleton className="h-64 w-full" />;

  return (
    <>
      {data.data.length > 0 ? (
        <AcademiesTable academies={data.data} />
      ) : (
        <TableEmpty message={search ? t("emptyFiltered") : t("empty")} />
      )}
      <TablePagination
        page={data.meta.page}
        limit={data.meta.limit}
        total={data.meta.total}
      />
    </>
  );
}
