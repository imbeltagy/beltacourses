"use client";

import { useResetPasswordSubmit } from "../hooks/use-reset-password-submit";
import { NewPasswordFields } from "./new-password-fields";
import { PasswordForm } from "./password-form";

export function ResetPasswordForm({
  token,
  submitLabel,
  onRejected,
  children,
}: {
  token: string;
  submitLabel: string;
  /** The API refused the token: expired, used or replaced. */
  onRejected: () => void;
  /** Fields below the passwords. */
  children?: React.ReactNode;
}) {
  const submission = useResetPasswordSubmit({ token, onRejected });

  return (
    <PasswordForm {...submission} submitLabel={submitLabel}>
      <NewPasswordFields />
      {children}
    </PasswordForm>
  );
}
