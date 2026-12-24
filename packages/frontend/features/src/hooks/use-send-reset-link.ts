"use client";

import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useForgotPassword } from "../api/hooks/auth/forgot-password-hook";
import { localizeError } from "../utils/localize-error";

export function useSendResetLink({ onSent }: { onSent: () => void }) {
  const { mutateAsync: forgotPassword, isPending } = useForgotPassword();
  const tErrors = useTranslations("errors");

  async function sendResetLink(email: string) {
    const result = await forgotPassword({ email });

    if (!result.success) {
      toast.danger(localizeError(tErrors, result.error, "forgotPassword"));
      return;
    }

    onSent();
  }

  return { sendResetLink, isPending };
}
