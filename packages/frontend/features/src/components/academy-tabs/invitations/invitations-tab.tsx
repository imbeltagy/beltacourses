"use client";

import { useTranslations } from "next-intl";
import { INVITATION_STATUSES } from "../../../types/api/academies";
import { toOneOf } from "../../../utils/list-query";
import { TableCard } from "../../table-card";
import { TableFilter } from "../../table-filter";
import { TableSearch } from "../../table-search";
import type { AcademyAccess, AcademyTabsQuery } from "../types";
import { InvitationsList } from "./invitations-list";
import { SendInvitationButton } from "./send-invitation-button";

export function InvitationsTab({
  academyId,
  access,
  query: { page, limit, search, role, status },
}: {
  academyId: string;
  access: AcademyAccess;
  query: AcademyTabsQuery;
}) {
  const t = useTranslations("academies.invitations");
  const tAcademies = useTranslations("academies");
  const { manageableRoles, canSendInvitations, canSetShare } = access;

  return (
    <TableCard
      filters={
        <>
          <TableSearch
            placeholder={t("searchPlaceholder")}
            label={t("searchLabel")}
          />
          {manageableRoles.length > 1 && (
            <TableFilter
              name="role"
              label={tAcademies("filterByRole")}
              allLabel={tAcademies("allRoles")}
              options={manageableRoles.map((id) => ({
                id,
                label: tAcademies(`roles.${id}`),
              }))}
            />
          )}
          <TableFilter
            name="status"
            label={tAcademies("filterByStatus")}
            allLabel={tAcademies("allStatuses")}
            options={INVITATION_STATUSES.map((id) => ({
              id,
              label: t(`status.${id}`),
            }))}
          />
          {canSendInvitations && (
            <div className="sm:ms-auto">
              <SendInvitationButton
                academyId={academyId}
                invitableRoles={manageableRoles}
                canSetShare={canSetShare}
              />
            </div>
          )}
        </>
      }
    >
      <InvitationsList
        academyId={academyId}
        access={access}
        query={{
          page,
          limit,
          search,
          role: toOneOf(manageableRoles, role),
          status: toOneOf(INVITATION_STATUSES, status),
        }}
      />
    </TableCard>
  );
}
