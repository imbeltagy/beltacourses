"use client";

import { useFormState, type SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useSendAcademyInvitation } from "../../../api/hooks/academies/send-academy-invitation-hook";
import type {
  AcademyInvitation,
  InvitableRole,
} from "../../../types/api/academies";
import { localizeError } from "../../../utils/localize-error";
import type { SendInvitationInputs } from "./send-invitation-schema";
import { useSendInvitationForm } from "./use-send-invitation-form";

export function useSendInvitationSubmit({
  academyId,
  invitableRoles,
  previous,
  onSent,
}: {
  academyId: string;
  invitableRoles: readonly InvitableRole[];
  previous?: AcademyInvitation;
  onSent: () => void;
}) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: sendInvitation } = useSendAcademyInvitation(academyId);
  const form = useSendInvitationForm(invitableRoles, previous);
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

    form.setError("root", {
      message: localizeError(tErrors, result.error, "sendAcademyInvitation"),
    });
  };

  return {
    form,
    onSubmit: form.handleSubmit(submit),
    isPending: isSubmitting,
  };
}
