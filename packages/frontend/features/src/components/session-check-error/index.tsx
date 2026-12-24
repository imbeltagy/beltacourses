"use client";

import { useTranslations } from "next-intl";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { localizeError } from "../../utils/localize-error";

export function SessionCheckError({ error }: { error: string }) {
  const t = useTranslations("errors");

  return <ErrorAlert message={localizeError(t, error, "getUser")} />;
}
