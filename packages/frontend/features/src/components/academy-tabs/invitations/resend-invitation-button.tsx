"use client";

import { useTranslations } from "next-intl";
import { Button, toast } from "@repo/frontend/ui";
import { useResendAcademyInvitation } from "../../../api/hooks/academies/resend-academy-invitation-hook";
import type { AcademyInvitation } from "../../../types/api/academies";
import { localizeError } from "../../../utils/localize-error";

export function ResendInvitationButton({
  academyId,
  invitation: { id, email },
}: {
  academyId: string;
  invitation: AcademyInvitation;
}) {
  const t = useTranslations("academies.invitations");
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: resendInvitation, isPending } =
    useResendAcademyInvitation(academyId);

  async function resend() {
    const result = await resendInvitation(id);

    if (result.success) {
      toast.success(tActions("invitationResent"));
    } else {
      toast.danger(
        localizeError(tErrors, result.error, "resendAcademyInvitation"),
      );
    }
  }

  return (
    <Button
      size="sm"
      variant="outline"
      aria-label={t("resendTo", { email })}
      isPending={isPending}
      onPress={resend}
    >
      {t("resend")}
    </Button>
  );
}
