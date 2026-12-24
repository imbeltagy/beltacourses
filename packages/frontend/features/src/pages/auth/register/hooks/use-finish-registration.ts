"use client";

import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import type { ActionResult } from "../../../../types/action";
import type { ClientErrorCodeValue } from "../../../../types/api/errors";
import { localizeError } from "../../../../utils/localize-error";
import { withQuery } from "../../../../utils/with-query";

const ACCOUNT_CREATED_LOGIN_FAILED: ClientErrorCodeValue =
  "ACCOUNT_CREATED_LOGIN_FAILED";

/** What every kind of registration does with its result. */
export function useFinishRegistration() {
  const router = useRouter();
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");

  return function finishRegistration(
    result: ActionResult,
    {
      destination,
      showError,
    }: { destination: string; showError: (message: string) => void },
  ) {
    if (result.success) {
      toast.success(tActions("accountReady"));
      router.replace(destination);
      router.refresh();
      return;
    }

    const message = localizeError(tErrors, result.error, "register");

    // The account exists by now, so submitting the form again could only fail.
    if (result.error === ACCOUNT_CREATED_LOGIN_FAILED) {
      toast.danger(message);
      router.replace(withQuery("/login", { redirect_to: destination }));
      return;
    }

    showError(message);
  };
}
