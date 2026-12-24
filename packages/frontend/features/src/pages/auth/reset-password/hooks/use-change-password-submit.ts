"use client";

import type { SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useChangePassword } from "../../../../api/hooks/auth/change-password-hook";
import { localizeError } from "../../../../utils/localize-error";
import type { ChangePasswordInputs } from "./password-schemas";
import { useChangePasswordForm } from "./use-change-password-form";

export function useChangePasswordSubmit() {
  const router = useRouter();
  const { mutateAsync: changePassword, data: lastResult } = useChangePassword();
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const form = useChangePasswordForm();

  const submit: SubmitHandler<ChangePasswordInputs> = async (data) => {
    const result = await changePassword({
      old_password: data.old_password,
      new_password: data.new_password,
      logout_other_sessions: data.logout_other_sessions,
    });

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "changePassword"),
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
