"use client";

import { useTranslations } from "next-intl";
import { RHFImageInput } from "@repo/frontend/components/form/rhf-image-input";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";

export function AcademyFields() {
  const t = useTranslations("academies.form");

  return (
    <>
      <RHFImageInput name="logo" label={t("logo")} />
      <RHFInput name="name" label={t("name")} type="text" />
      <RHFInput
        name="description"
        label={t("description")}
        multiline
        rows={4}
      />
    </>
  );
}
