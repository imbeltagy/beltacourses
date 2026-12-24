"use client";

import { useTranslations } from "next-intl";
import { Alert, Skeleton } from "@repo/frontend/ui";
import { useListAcademyMembers } from "../../../api/hooks/academies/list-academy-members-hook";
import type {
  Academy,
  ListAcademyMembersQuery,
} from "../../../types/api/academies";
import { errorCode } from "../../../utils/action-error";
import { localizeError } from "../../../utils/localize-error";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { TableEmpty } from "../../table-empty";
import { TablePagination } from "../../table-pagination";
import type { AcademyAccess } from "../types";
import { MembersTable } from "./members-table";

export function MembersList({
  academy,
  access,
  query,
}: {
  academy: Academy;
  access: AcademyAccess;
  query: ListAcademyMembersQuery;
}) {
  const t = useTranslations("academies.members");
  const tErrors = useTranslations("errors");
  const { data, error } = useListAcademyMembers(academy.id, query);
  const code = errorCode(error);

  if (code) {
    return (
      <ErrorAlert
        message={localizeError(tErrors, code, "listAcademyMembers")}
      />
    );
  }
  if (!data) return <Skeleton className="h-64 w-full" />;

  const lacksShare = data.data.some(
    ({ role, status, profit_share }) =>
      role === "teacher" && status === "active" && profit_share === null,
  );

  return (
    <>
      {access.canSetShare && lacksShare && (
        <Alert status="warning" className="mb-4">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{t("shareMissing")}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
      {data.data.length > 0 ? (
        <MembersTable academy={academy} access={access} members={data.data} />
      ) : (
        <TableEmpty message={t("empty")} />
      )}
      <TablePagination
        page={data.meta.page}
        limit={data.meta.limit}
        total={data.meta.total}
      />
    </>
  );
}
