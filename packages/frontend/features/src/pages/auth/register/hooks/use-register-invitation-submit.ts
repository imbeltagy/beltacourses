"use client";

import type { SubmitHandler } from "react-hook-form";
import { useRegisterInvitation } from "../../../../api/hooks/auth/register-invitation-hook";
import type { InvitationLookup } from "../../../../types/api/academies";
import type { AccountInputs } from "./account-schema";
import { useAccountForm } from "./use-account-form";
import { useFinishRegistration } from "./use-finish-registration";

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
  const form = useAccountForm({ email: invitation.email });

  const submit: SubmitHandler<AccountInputs> = async ({
    name,
    password,
    avatar,
  }) => {
    const result = await registerInvitation({
      invitation_token: token,
      email: invitation.email,
      name,
      password,
      avatar,
    });

    finishRegistration(result, {
      destination: `/academies/${invitation.academy.id}`,
      showError: (message) => form.setError("root", { message }),
    });
  };

  return {
    form,
    onSubmit: form.handleSubmit(submit),
    // Stays pending after success, until the next page loads.
    isPending: form.formState.isSubmitting || lastResult?.success === true,
  };
}
