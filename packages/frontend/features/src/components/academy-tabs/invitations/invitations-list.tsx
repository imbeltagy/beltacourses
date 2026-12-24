"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { useListAcademyInvitations } from "../../../api/hooks/academies/list-academy-invitations-hook";
import type { ListAcademyInvitationsQuery } from "../../../types/api/academies";
import { errorCode } from "../../../utils/action-error";
import { localizeError } from "../../../utils/localize-error";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { TableEmpty } from "../../table-empty";
import { TablePagination } from "../../table-pagination";
import type { AcademyAccess } from "../types";
import { InvitationsTable } from "./invitations-table";

export function InvitationsList({
  academyId,
  access,
  query,
}: {
  academyId: string;
  access: AcademyAccess;
  query: ListAcademyInvitationsQuery;
}) {
  const t = useTranslations("academies.invitations");
  const tErrors = useTranslations("errors");
  const { data, error } = useListAcademyInvitations(academyId, query);
  const code = errorCode(error);

  if (code) {
    return (
      <ErrorAlert
        message={localizeError(tErrors, code, "listAcademyInvitations")}
      />
    );
  }
  if (!data) return <Skeleton className="h-64 w-full" />;

  const isFiltered = Boolean(query.search || query.role || query.status);

  return (
    <>
      {data.data.length > 0 ? (
        <InvitationsTable
          academyId={academyId}
          access={access}
          invitations={data.data}
        />
      ) : (
        <TableEmpty message={isFiltered ? t("emptyFiltered") : t("empty")} />
      )}
      <TablePagination
        page={data.meta.page}
        limit={data.meta.limit}
        total={data.meta.total}
      />
    </>
  );
}
