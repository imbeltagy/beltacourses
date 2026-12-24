"use client";

import type { SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useResetPassword } from "../../../../api/hooks/auth/reset-password-hook";
import type { ApiErrorCode } from "../../../../types/api/errors";
import { localizeError } from "../../../../utils/localize-error";
import type { ResetPasswordInputs } from "./password-schemas";
import { useResetPasswordForm } from "./use-reset-password-form";

const INVALID_RESET_TOKEN: ApiErrorCode = "INVALID_RESET_TOKEN";

export function useResetPasswordSubmit({
  token,
  onRejected,
}: {
  token: string;
  onRejected: () => void;
}) {
  const router = useRouter();
  const { mutateAsync: resetPassword, data: lastResult } = useResetPassword();
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const form = useResetPasswordForm();

  const submit: SubmitHandler<ResetPasswordInputs> = async (data) => {
    const result = await resetPassword({
      token,
      new_password: data.new_password,
      logout_other_sessions: data.logout_other_sessions,
    });

    if (!result.success) {
      if (result.error === INVALID_RESET_TOKEN) {
        onRejected();
        return;
      }

      form.setError("root", {
        message: localizeError(tErrors, result.error, "resetPassword"),
      });
      return;
    }

    toast.success(tActions("passwordSaved"));

    router.replace("/");
    router.refresh();
  };

  return {
    form,
    onSubmit: form.handleSubmit(submit),
    // Stays pending after success: until the home page loads, a second submit
    // would fail and look like an error.
    isPending: form.formState.isSubmitting || lastResult?.success === true,
  };
}
