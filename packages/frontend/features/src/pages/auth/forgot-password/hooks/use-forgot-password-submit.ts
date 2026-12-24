"use client";

import type { SubmitHandler } from "react-hook-form";
import { useSendResetLink } from "../../../../hooks/use-send-reset-link";
import type { ForgotPasswordInputs } from "./forgot-password-schema";
import { useForgotPasswordForm } from "./use-forgot-password-form";

export function useForgotPasswordSubmit({ onSent }: { onSent: () => void }) {
  const { sendResetLink } = useSendResetLink({ onSent });
  const form = useForgotPasswordForm();

  const submit: SubmitHandler<ForgotPasswordInputs> = ({ email }) =>
    sendResetLink(email);

  return { form, onSubmit: form.handleSubmit(submit) };
}
