"use client";

import { useTranslations } from "next-intl";
import { Spinner } from "@repo/frontend/ui";

export function CheckingSession() {
  const t = useTranslations("common");

  return (
    <div role="status" aria-label={t("loading")}>
      <Spinner />
    </div>
  );
}
