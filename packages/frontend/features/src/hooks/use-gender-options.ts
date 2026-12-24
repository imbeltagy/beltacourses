"use client";

import { useTranslations } from "next-intl";
import { GENDERS } from "../types/api/users";
import { NO_GENDER } from "../utils/profile-form";

export function useGenderOptions() {
  const t = useTranslations("genders");

  return [
    { value: NO_GENDER, label: t("none") },
    ...GENDERS.map((value) => ({ value, label: t(value) })),
  ];
}
