"use client";

import { useFormatter, useTranslations } from "next-intl";
import { StatusBadge, Table } from "@repo/frontend/ui";
import { DATE_FORMAT } from "../../../configs/formats";
import type { AcademyInvitation } from "../../../types/api/academies";
import type { AcademyAccess } from "../types";
import { CancelInvitationButton } from "./cancel-invitation-button";
import { STATUS_VARIANTS } from "./constants";
import { ResendInvitationButton } from "./resend-invitation-button";
import { SendInvitationAgainButton } from "./send-invitation-again-button";

export function InvitationsTable({
  academyId,
  access: {
    canSendInvitations,
    canCancelInvitations,
    canSetShare,
    manageableRoles,
  },
  invitations,
}: {
  academyId: string;
  access: AcademyAccess;
  invitations: AcademyInvitation[];
}) {
  const t = useTranslations("academies.invitations");
  const tAcademies = useTranslations("academies");
  const format = useFormatter();
  const hasActions = canSendInvitations || canCancelInvitations;

  return (
    <Table>
      <Table.ScrollContainer>
        <Table.Content aria-label={tAcademies("tabs.invitations")}>
          <Table.Header>
            <Table.Column id="email" isRowHeader>
              {t("columns.email")}
            </Table.Column>
            <Table.Column id="role">{t("columns.role")}</Table.Column>
            <Table.Column id="status">{t("columns.status")}</Table.Column>
            <Table.Column id="created">{t("columns.created")}</Table.Column>
            <Table.Column id="expires">{t("columns.expires")}</Table.Column>
            {hasActions && (
              <Table.Column id="actions">
                <span className="sr-only">{tAcademies("actions")}</span>
              </Table.Column>
            )}
          </Table.Header>
          <Table.Body>
            {invitations.map((invitation) => {
              const { id, email, role, status } = invitation;
              const isOpen = status === "pending" || status === "expired";

              return (
                <Table.Row key={id} id={id}>
                  <Table.Cell className="font-medium">{email}</Table.Cell>
                  <Table.Cell>
                    <StatusBadge variant="secondary">
                      {tAcademies(`roles.${role}`)}
                    </StatusBadge>
                  </Table.Cell>
                  <Table.Cell>
                    <StatusBadge variant={STATUS_VARIANTS[status]}>
                      {t(`status.${status}`)}
                    </StatusBadge>
                  </Table.Cell>
                  <Table.Cell className="text-muted whitespace-nowrap">
                    {format.dateTime(
                      new Date(invitation.created_at),
                      DATE_FORMAT,
                    )}
                  </Table.Cell>
                  <Table.Cell className="text-muted whitespace-nowrap">
                    {format.dateTime(
                      new Date(invitation.expires_at),
                      DATE_FORMAT,
                    )}
                  </Table.Cell>
                  {hasActions && (
                    <Table.Cell>
                      <div className="flex justify-end gap-2">
                        {canSendInvitations && isOpen && (
                          <ResendInvitationButton
                            academyId={academyId}
                            invitation={invitation}
                          />
                        )}
                        {canSendInvitations && status === "cancelled" && (
                          <SendInvitationAgainButton
                            academyId={academyId}
                            invitableRoles={manageableRoles}
                            canSetShare={canSetShare}
                            invitation={invitation}
                          />
                        )}
                        {canCancelInvitations && isOpen && (
                          <CancelInvitationButton
                            academyId={academyId}
                            invitation={invitation}
                          />
                        )}
                      </div>
                    </Table.Cell>
                  )}
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}
