"use client";

import { useTranslations } from "next-intl";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";

export function AccountFields({
  emailNote,
}: {
  /** Shown right below the email. */
  emailNote?: React.ReactNode;
}) {
  const t = useTranslations("common");

  return (
    <>
      <RHFInput
        name="name"
        label={t("fullName")}
        type="text"
        autoComplete="name"
      />
      <div className="flex flex-col gap-2">
        <RHFInput
          name="email"
          label={t("email")}
          type="email"
          autoComplete="email"
        />
        {emailNote}
      </div>
      <RHFInput
        name="password"
        label={t("password")}
        type="password"
        autoComplete="new-password"
      />
    </>
  );
}
