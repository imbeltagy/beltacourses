"use client";

import { useFormState, type SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useSendAcademyInvitation } from "../../../api/hooks/academies/send-academy-invitation-hook";
import type { InvitableRole } from "../../../types/api/academies";
import type { ApiErrorCode } from "../../../types/api/errors";
import { localizeError } from "../../../utils/localize-error";
import type { SendInvitationInputs } from "./send-invitation-schema";
import { useSendInvitationForm } from "./use-send-invitation-form";

/** Refusals that another email would solve. */
const EMAIL_ERRORS: string[] = [
  "ALREADY_ACADEMY_MEMBER",
  "INVITATION_ALREADY_PENDING",
  "STAFF_CANNOT_JOIN_ACADEMY",
] satisfies ApiErrorCode[];

export function useSendInvitationSubmit({
  academyId,
  invitableRoles,
  onSent,
}: {
  academyId: string;
  invitableRoles: readonly InvitableRole[];
  onSent: () => void;
}) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: sendInvitation } = useSendAcademyInvitation(academyId);
  const form = useSendInvitationForm(invitableRoles);
  const { isSubmitting } = useFormState({ control: form.control });

  const submit: SubmitHandler<SendInvitationInputs> = async ({
    email,
    role,
  }) => {
    if (!role) return;

    const result = await sendInvitation({ email, role });

    if (result.success) {
      toast.success(tActions("invitationSent"));
      onSent();
      return;
    }

    const message = localizeError(
      tErrors,
      result.error,
      "sendAcademyInvitation",
    );
    if (EMAIL_ERRORS.includes(result.error)) {
      form.setError("email", { message }, { shouldFocus: true });
    } else {
      toast.danger(message);
    }
  };

  return {
    form,
    onSubmit: form.handleSubmit(submit),
    isPending: isSubmitting,
  };
}
