"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useResendConfirmation } from "../api/hooks/auth/resend-confirmation-hook";
import type { ApiErrorCode } from "../types/api/errors";
import { localizeError } from "../utils/localize-error";

const EMAIL_ALREADY_SENT: ApiErrorCode = "EMAIL_ALREADY_SENT";

type Status = "notSent" | "sent" | "alreadySent";

export function useSendConfirmationEmail() {
  const { mutateAsync: resendConfirmation, isPending } =
    useResendConfirmation();
  const [status, setStatus] = useState<Status>("notSent");
  const tErrors = useTranslations("errors");

  async function sendConfirmationEmail() {
    const result = await resendConfirmation();

    if (result.success) {
      setStatus("sent");
    } else if (result.error === EMAIL_ALREADY_SENT) {
      setStatus("alreadySent");
    } else {
      toast.danger(localizeError(tErrors, result.error, "resendConfirmation"));
    }
  }

  return { sendConfirmationEmail, isPending, status };
}
