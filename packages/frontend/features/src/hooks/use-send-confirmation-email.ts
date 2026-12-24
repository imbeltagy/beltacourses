"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useResendConfirmation } from "../api/hooks/auth/resend-confirmation-hook";
import type { ApiErrorCode } from "../types/api/errors";
import { localizeError } from "../utils/localize-error";

const TOO_MANY_REQUESTS: ApiErrorCode = "TOO_MANY_REQUESTS";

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
    } else if (result.error === TOO_MANY_REQUESTS) {
      setStatus("alreadySent");
    } else {
      toast.danger(localizeError(tErrors, result.error, "resendConfirmation"));
    }
  }

  return { sendConfirmationEmail, isPending, status };
}
