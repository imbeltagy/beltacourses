"use client";

import type { SubmitHandler } from "react-hook-form";
import { useRegister } from "../../../../api/hooks/auth/register-hook";
import type { RegisterableRole } from "../../../../types/api/auth";
import type { AccountInputs } from "./account-schema";
import { useAccountForm } from "./use-account-form";
import { useFinishRegistration } from "./use-finish-registration";

export function useRegisterSubmit({
  role,
  redirectTo = "/",
}: {
  role: RegisterableRole;
  redirectTo: string | undefined;
}) {
  const { mutateAsync: register, data: lastResult } = useRegister();
  const finishRegistration = useFinishRegistration();
  const form = useAccountForm();

  const submit: SubmitHandler<AccountInputs> = async (data) => {
    finishRegistration(await register({ ...data, role }), {
      destination: redirectTo,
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
