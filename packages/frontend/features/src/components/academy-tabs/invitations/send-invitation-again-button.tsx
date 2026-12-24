"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";
import type {
  AcademyInvitation,
  InvitableRole,
} from "../../../types/api/academies";
import { SendInvitationDialog } from "./send-invitation-dialog";

export function SendInvitationAgainButton({
  academyId,
  invitableRoles,
  canSetShare,
  invitation,
}: {
  academyId: string;
  invitableRoles: readonly InvitableRole[];
  canSetShare: boolean;
  invitation: AcademyInvitation;
}) {
  const t = useTranslations("academies.invitations");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        aria-label={t("resendTo", { email: invitation.email })}
        onPress={() => setIsOpen(true)}
      >
        {t("resend")}
      </Button>
      {isOpen && (
        <SendInvitationDialog
          academyId={academyId}
          invitableRoles={invitableRoles}
          canSetShare={canSetShare}
          previous={invitation}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
