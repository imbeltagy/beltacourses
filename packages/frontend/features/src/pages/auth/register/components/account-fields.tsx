"use client";

import { useTranslations } from "next-intl";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";

export function AccountFields() {
  const t = useTranslations("common");

  return (
    <>
      <RHFInput
        name="name"
        label={t("fullName")}
        type="text"
        autoComplete="name"
      />
      <RHFInput
        name="email"
        label={t("email")}
        type="email"
        autoComplete="email"
      />
      <RHFInput
        name="password"
        label={t("password")}
        type="password"
        autoComplete="new-password"
      />
    </>
  );
}
