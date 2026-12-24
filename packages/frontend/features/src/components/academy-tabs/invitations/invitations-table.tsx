"use client";

import { useFormatter, useTranslations } from "next-intl";
import { StatusBadge, Table } from "@repo/frontend/ui";
import { DATE_FORMAT } from "../../../configs/formats";
import type {
  AcademyInvitation,
  InvitationStatus,
} from "../../../types/api/academies";
import { CancelInvitationButton } from "./cancel-invitation-button";
import { ResendInvitationButton } from "./resend-invitation-button";

const STATUS_VARIANTS: Record<
  InvitationStatus,
  React.ComponentProps<typeof StatusBadge>["variant"]
> = {
  pending: "default",
  accepted: "secondary",
  declined: "outline",
  cancelled: "outline",
  expired: "outline",
};

export function InvitationsTable({
  academyId,
  invitations,
}: {
  academyId: string;
  invitations: AcademyInvitation[];
}) {
  const t = useTranslations("academies.invitations");
  const tAcademies = useTranslations("academies");
  const format = useFormatter();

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
            <Table.Column id="actions">
              <span className="sr-only">{tAcademies("actions")}</span>
            </Table.Column>
          </Table.Header>
          <Table.Body>
            {invitations.map((invitation) => {
              const { id, email, role, status } = invitation;
              const isPending = status === "pending";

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
                  <Table.Cell>
                    <div className="flex justify-end gap-2">
                      {(isPending || status === "expired") && (
                        <ResendInvitationButton
                          academyId={academyId}
                          invitation={invitation}
                        />
                      )}
                      {isPending && (
                        <CancelInvitationButton
                          academyId={academyId}
                          invitation={invitation}
                        />
                      )}
                    </div>
                  </Table.Cell>
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}
