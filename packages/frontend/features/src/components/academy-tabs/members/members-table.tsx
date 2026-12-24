"use client";

import { useFormatter, useTranslations } from "next-intl";
import { StatusBadge, Table } from "@repo/frontend/ui";
import { DATE_FORMAT } from "../../../configs/formats";
import type { Academy, AcademyMember } from "../../../types/api/academies";
import { UserAvatar } from "../../user-avatar";
import type { AcademyAccess } from "../types";
import { EditShareButton } from "./edit-share-button";
import { RemoveMemberButton } from "./remove-member-button";

export function MembersTable({
  academy,
  access: {
    canReadMemberDetails,
    canRemoveMembers,
    canSetShare,
    manageableRoles,
  },
  members,
}: {
  academy: Academy;
  access: AcademyAccess;
  members: AcademyMember[];
}) {
  const t = useTranslations("academies.members");
  const tAcademies = useTranslations("academies");
  const format = useFormatter();

  const formatDate = (date: string) =>
    format.dateTime(new Date(date), DATE_FORMAT);
  const canRemove = ({ role, status }: AcademyMember) =>
    status === "active" &&
    manageableRoles.some((manageable) => manageable === role);

  // The API gives a teacher only their own share.
  const showsShare = members.some(
    (member) => member.profit_share !== undefined,
  );
  const hasShare = (member: AcademyMember) =>
    member.role === "teacher" || typeof member.profit_share === "number";
  const hasActions = canRemoveMembers || canSetShare;
  const shareOf = ({ profit_share }: AcademyMember) => {
    if (profit_share === undefined) return "—";
    if (profit_share === null) {
      return (
        <StatusBadge variant="soft-warning">{t("shareNotSet")}</StatusBadge>
      );
    }

    return format.number(profit_share / 100, { style: "percent" });
  };

  return (
    <Table>
      <Table.ScrollContainer>
        <Table.Content aria-label={tAcademies("tabs.members")}>
          <Table.Header>
            <Table.Column id="name" isRowHeader>
              {t("columns.name")}
            </Table.Column>
            {canReadMemberDetails && (
              <Table.Column id="role">{t("columns.role")}</Table.Column>
            )}
            {canReadMemberDetails && (
              <Table.Column id="status">{t("columns.status")}</Table.Column>
            )}
            {showsShare && (
              <Table.Column id="share">{t("columns.share")}</Table.Column>
            )}
            <Table.Column id="joined">{t("columns.joined")}</Table.Column>
            {canReadMemberDetails && (
              <Table.Column id="left">{t("columns.left")}</Table.Column>
            )}
            {hasActions && (
              <Table.Column id="actions">
                <span className="sr-only">{tAcademies("actions")}</span>
              </Table.Column>
            )}
          </Table.Header>
          <Table.Body>
            {members.map((member) => (
              <Table.Row key={member.user.id} id={member.user.id}>
                <Table.Cell>
                  <div className="flex items-center gap-3">
                    <UserAvatar user={member.user} className="size-8" />
                    <div className="min-w-0">
                      <div className="truncate font-medium">
                        {member.user.name}
                      </div>
                      <div className="text-muted truncate text-xs">
                        {member.user.email}
                      </div>
                    </div>
                  </div>
                </Table.Cell>
                {canReadMemberDetails && (
                  <Table.Cell>
                    {member.role && (
                      <StatusBadge variant="secondary">
                        {tAcademies(`roles.${member.role}`)}
                      </StatusBadge>
                    )}
                  </Table.Cell>
                )}
                {canReadMemberDetails && (
                  <Table.Cell>
                    {member.status && (
                      <StatusBadge
                        variant={
                          member.status === "active" ? "default" : "outline"
                        }
                      >
                        {t(`status.${member.status}`)}
                      </StatusBadge>
                    )}
                  </Table.Cell>
                )}
                {showsShare && (
                  <Table.Cell>
                    {hasShare(member) ? shareOf(member) : "—"}
                  </Table.Cell>
                )}
                <Table.Cell className="text-muted whitespace-nowrap">
                  {formatDate(member.joined_at)}
                </Table.Cell>
                {canReadMemberDetails && (
                  <Table.Cell className="text-muted whitespace-nowrap">
                    {member.left_at ? formatDate(member.left_at) : "—"}
                  </Table.Cell>
                )}
                {hasActions && (
                  <Table.Cell>
                    <div className="flex justify-end gap-2">
                      {canSetShare && member.role === "teacher" && (
                        <EditShareButton academy={academy} member={member} />
                      )}
                      {canRemoveMembers && canRemove(member) && (
                        <RemoveMemberButton academy={academy} member={member} />
                      )}
                    </div>
                  </Table.Cell>
                )}
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}
