"use client";

import { useTranslations } from "next-intl";
import { AcademyForm } from "../../../../components/academy-form";
import { useCreateAcademySubmit } from "../hooks/use-create-academy-submit";

export function AcademyCreateForm() {
  const t = useTranslations("academies.form");

  return (
    <AcademyForm {...useCreateAcademySubmit()} submitLabel={t("create")} />
  );
}
