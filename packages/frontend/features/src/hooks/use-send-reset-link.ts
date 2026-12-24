"use client";

import { useTranslations } from "next-intl";
import { useForgotPassword } from "../api/hooks/auth/forgot-password-hook";
import { localizeError } from "../utils/localize-error";

export function useSendResetLink({
  onSent,
  onError,
}: {
  onSent: () => void;
  onError: (message: string) => void;
}) {
  const { mutateAsync: forgotPassword, isPending } = useForgotPassword();
  const tErrors = useTranslations("errors");

  async function sendResetLink(email: string) {
    const result = await forgotPassword({ email });

    if (!result.success) {
      onError(localizeError(tErrors, result.error, "forgotPassword"));
      return;
    }

    onSent();
  }

  return { sendResetLink, isPending };
}
