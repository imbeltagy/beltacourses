"use client";

import { useState } from "react";
import type { SubmitHandler } from "react-hook-form";
import { useRegisterInvitation } from "../../../../api/hooks/auth/register-invitation-hook";
import type { InvitationLookup } from "../../../../types/api/academies";
import type { ApiErrorCode } from "../../../../types/api/errors";
import type { AccountInputs } from "./account-schema";
import { useAccountForm } from "./use-account-form";
import { useFinishRegistration } from "./use-finish-registration";

type Rejection = "invalidToken" | "hasAccount";

const REJECTIONS: Partial<Record<string, Rejection>> = {
  INVALID_INVITATION_TOKEN: "invalidToken",
  EMAIL_ALREADY_EXISTS: "hasAccount",
} satisfies Partial<Record<ApiErrorCode, Rejection>>;

export function useRegisterInvitationSubmit({
  token,
  invitation,
}: {
  token: string;
  invitation: InvitationLookup;
}) {
  const { mutateAsync: registerInvitation, data: lastResult } =
    useRegisterInvitation();
  const finishRegistration = useFinishRegistration();
  const [rejection, setRejection] = useState<Rejection>();
  const form = useAccountForm({ email: invitation.email });

  const submit: SubmitHandler<AccountInputs> = async ({ name, password }) => {
    const result = await registerInvitation({
      invitation_token: token,
      email: invitation.email,
      name,
      password,
    });
    const reason = result.success ? undefined : REJECTIONS[result.error];

    if (reason) {
      setRejection(reason);
      return;
    }

    finishRegistration(result, `/academies/${invitation.academy.id}`);
  };

  return {
    rejection,
    form,
    onSubmit: form.handleSubmit(submit),
    // Stays pending after success, until the next page loads.
    isPending: form.formState.isSubmitting || lastResult?.success === true,
  };
}
