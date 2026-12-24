"use client";

import { useResetPasswordSubmit } from "../hooks/use-reset-password-submit";
import { NewPasswordFields } from "./new-password-fields";
import { PasswordForm } from "./password-form";

export function ResetPasswordForm({
  token,
  submitLabel,
  onRejected,
}: {
  token: string;
  submitLabel: string;
  /** The API refused the token: expired, used or replaced. */
  onRejected: () => void;
}) {
  const submission = useResetPasswordSubmit({ token, onRejected });

  return (
    <PasswordForm {...submission} submitLabel={submitLabel}>
      <NewPasswordFields />
    </PasswordForm>
  );
}
