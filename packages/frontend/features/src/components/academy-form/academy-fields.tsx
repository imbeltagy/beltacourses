"use client";

import { useTranslations } from "next-intl";
import { RHFFileInput } from "@repo/frontend/components/form/rhf-file-input";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";

export function AcademyFields({ logoHint }: { logoHint?: string }) {
  const t = useTranslations("academies.form");

  return (
    <>
      <RHFInput name="name" label={t("name")} type="text" />
      <RHFInput
        name="description"
        label={t("description")}
        multiline
        rows={4}
      />
      <RHFFileInput
        name="logo"
        label={t("logo")}
        accept="image/*"
        helperText={logoHint}
      />
    </>
  );
}
