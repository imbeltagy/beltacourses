"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button, toast } from "@repo/frontend/ui";
import { useCancelAcademyInvitation } from "../../../api/hooks/academies/cancel-academy-invitation-hook";
import type { AcademyInvitation } from "../../../types/api/academies";
import { localizeError } from "../../../utils/localize-error";
import { ConfirmDialog } from "../../confirm-dialog";

export function CancelInvitationButton({
  academyId,
  invitation: { id, email, status },
}: {
  academyId: string;
  invitation: AcademyInvitation;
}) {
  const t = useTranslations("academies.invitations");
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const [isConfirming, setIsConfirming] = useState(false);
  const { mutateAsync: cancelInvitation, isPending } =
    useCancelAcademyInvitation(academyId);

  async function cancel() {
    const result = await cancelInvitation(id);

    setIsConfirming(false);
    if (result.success) {
      toast.success(tActions("invitationCancelled"));
    } else {
      toast.danger(
        localizeError(tErrors, result.error, "cancelAcademyInvitation"),
      );
    }
  }

  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        aria-label={t("cancelTo", { email })}
        onPress={() => setIsConfirming(true)}
      >
        {t("cancel")}
      </Button>
      <ConfirmDialog
        title={t("cancelTitle")}
        description={t(
          status === "expired" ? "cancelExpiredBody" : "cancelBody",
          { email },
        )}
        confirmLabel={t("cancelConfirm")}
        cancelLabel={t("keep")}
        isOpen={isConfirming}
        isPending={isPending}
        onClose={() => setIsConfirming(false)}
        onConfirm={cancel}
      />
    </>
  );
}
