"use client";

import { useTranslations } from "next-intl";
import { RHFCheckbox } from "@repo/frontend/components/form/rhf-checkbox";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";

export function NewPasswordFields() {
  const t = useTranslations("auth.passwordFields");

  return (
    <>
      <RHFInput
        name="new_password"
        label={t("newPassword")}
        type="password"
        autoComplete="new-password"
      />
      <RHFInput
        name="confirm_password"
        label={t("confirmPassword")}
        type="password"
        autoComplete="new-password"
      />
      <RHFCheckbox
        name="logout_other_sessions"
        label={t("logoutOtherSessions")}
      />
    </>
  );
}
