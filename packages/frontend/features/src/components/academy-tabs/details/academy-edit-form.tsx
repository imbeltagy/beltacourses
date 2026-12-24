"use client";

import { useTranslations } from "next-intl";
import type { Academy } from "../../../types/api/academies";
import { AcademyForm } from "../../academy-form";
import { useUpdateAcademySubmit } from "./use-update-academy-submit";

export function AcademyEditForm({ academy }: { academy: Academy }) {
  const t = useTranslations("academies.form");

  return (
    <AcademyForm
      {...useUpdateAcademySubmit(academy)}
      submitLabel={t("save")}
      logoHint={t("logoReplaceHint")}
    />
  );
}
