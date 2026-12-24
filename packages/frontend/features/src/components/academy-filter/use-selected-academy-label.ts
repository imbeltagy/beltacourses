"use client";

import { useTranslations } from "next-intl";
import { useGetAcademy } from "../../api/hooks/academies/get-academy-hook";

/** What the academy filter shows while closed. The URL holds only the id. */
export function useSelectedAcademyLabel(academyId: string | undefined): string {
  const t = useTranslations("admin.academyFilter");
  const tCommon = useTranslations("common");
  const { data: academy, error } = useGetAcademy(academyId ?? "", {
    enabled: academyId !== undefined,
  });

  if (academyId === undefined) return t("all");
  if (academy) return academy.name;
  return error ? t("unknown") : tCommon("loading");
}
