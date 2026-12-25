"use client";

import { useTranslations } from "next-intl";

/** "About 5 minutes left". */
export function useTimeLeft(seconds: number | undefined) {
  const t = useTranslations("courses.upload.timeLeft");

  if (seconds === undefined) return undefined;
  if (seconds < 60) return t("seconds");

  const minutes = Math.round(seconds / 60);
  return minutes < 90
    ? t("minutes", { count: minutes })
    : t("hours", { count: Math.round(minutes / 60) });
}
