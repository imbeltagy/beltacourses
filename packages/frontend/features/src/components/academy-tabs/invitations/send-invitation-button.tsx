"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import type { InvitableRole } from "../../../types/api/academies";
import { Dialog } from "../../dialog";
import { SendInvitationForm } from "./send-invitation-form";

export function SendInvitationButton({
  academyId,
  invitableRoles,
}: {
  academyId: string;
  invitableRoles: readonly InvitableRole[];
}) {
  const t = useTranslations("academies.invitations");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button className="max-sm:w-full" onPress={() => setIsOpen(true)}>
        <Plus aria-hidden="true" />
        {t("send")}
      </Button>
      <Dialog
        title={t("send")}
        description={t("sendDescription")}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <SendInvitationForm
          academyId={academyId}
          invitableRoles={invitableRoles}
          onClose={() => setIsOpen(false)}
        />
      </Dialog>
    </>
  );
}
