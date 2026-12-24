"use client";

import { useTranslations } from "next-intl";
import { RHFCheckbox } from "@repo/frontend/components/form/rhf-checkbox";

export function LogoutOtherSessionsField() {
  const t = useTranslations("auth.passwordFields");

  return (
    <RHFCheckbox
      name="logout_other_sessions"
      label={t("logoutOtherSessions")}
    />
  );
}
