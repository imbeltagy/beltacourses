"use client";

import { useTranslations } from "next-intl";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { useChangePasswordSubmit } from "../hooks/use-change-password-submit";
import { NewPasswordFields } from "./new-password-fields";
import { PasswordForm } from "./password-form";

export function ChangePasswordForm() {
  const t = useTranslations("auth.changePassword");
  const submission = useChangePasswordSubmit();

  return (
    <PasswordForm {...submission} submitLabel={t("submit")}>
      <RHFInput
        name="old_password"
        label={t("oldPassword")}
        type="password"
        autoComplete="current-password"
      />
      <NewPasswordFields />
    </PasswordForm>
  );
}
