"use client";

import { useTranslations } from "next-intl";
import {
  ACADEMY_ROLES,
  MEMBER_STATUSES,
  type Academy,
} from "../../../types/api/academies";
import { toOneOf } from "../../../utils/list-query";
import { TableCard } from "../../table-card";
import { TableFilter } from "../../table-filter";
import { TableSearch } from "../../table-search";
import type { AcademyAccess, AcademyTabsQuery } from "../types";
import { MembersList } from "./members-list";

export function MembersTab({
  academy,
  access,
  query: { page, limit, search, role, status },
}: {
  academy: Academy;
  access: AcademyAccess;
  query: AcademyTabsQuery;
}) {
  const t = useTranslations("academies.members");
  const tAcademies = useTranslations("academies");

  return (
    <TableCard
      filters={
        <>
          <TableSearch
            placeholder={t("searchPlaceholder")}
            label={t("searchLabel")}
          />
          {access.canReadMemberDetails && (
            <>
              <TableFilter
                name="role"
                label={tAcademies("filterByRole")}
                allLabel={tAcademies("allRoles")}
                options={ACADEMY_ROLES.map((id) => ({
                  id,
                  label: tAcademies(`roles.${id}`),
                }))}
              />
              <TableFilter
                name="status"
                label={tAcademies("filterByStatus")}
                allLabel={tAcademies("allStatuses")}
                options={MEMBER_STATUSES.map((id) => ({
                  id,
                  label: t(`status.${id}`),
                }))}
              />
            </>
          )}
        </>
      }
    >
      <MembersList
        academy={academy}
        access={access}
        query={{
          page,
          limit,
          search,
          role: toOneOf(ACADEMY_ROLES, role),
          status: toOneOf(MEMBER_STATUSES, status),
        }}
      />
    </TableCard>
  );
}
