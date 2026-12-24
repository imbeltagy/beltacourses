"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useResendConfirmation } from "../api/hooks/auth/resend-confirmation-hook";
import type { ApiErrorCode } from "../types/api/errors";
import { localizeError } from "../utils/localize-error";

const TOO_MANY_REQUESTS: ApiErrorCode = "TOO_MANY_REQUESTS";

export function useSendConfirmationEmail() {
  const { mutateAsync: resendConfirmation, isPending } =
    useResendConfirmation();
  const [isSent, setIsSent] = useState(false);
  const t = useTranslations("emailConfirmation");
  const tErrors = useTranslations("errors");

  async function sendConfirmationEmail() {
    const result = await resendConfirmation();

    if (!result.success) {
      toast.danger(
        result.error === TOO_MANY_REQUESTS
          ? t("tooSoon")
          : localizeError(tErrors, result.error, "resendConfirmation"),
      );
      return;
    }

    setIsSent(true);
  }

  return { sendConfirmationEmail, isPending, isSent };
}
