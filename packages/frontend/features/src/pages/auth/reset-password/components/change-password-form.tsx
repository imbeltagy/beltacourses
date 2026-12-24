"use client";

import { useTranslations } from "next-intl";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { AuthForm } from "../../../../components/auth-form";
import { useChangePasswordSubmit } from "../hooks/use-change-password-submit";
import { LogoutOtherSessionsField } from "./logout-other-sessions-field";
import { NewPasswordFields } from "./new-password-fields";

export function ChangePasswordForm() {
  const t = useTranslations("auth.changePassword");
  const submission = useChangePasswordSubmit();

  return (
    <AuthForm {...submission} submitLabel={t("submit")}>
      <RHFInput
        name="old_password"
        label={t("oldPassword")}
        type="password"
        autoComplete="current-password"
      />
      <NewPasswordFields />
      <LogoutOtherSessionsField />
    </AuthForm>
  );
}
