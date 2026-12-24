"use client";

import { useTranslations } from "next-intl";
import { Alert } from "@repo/frontend/ui";
import { localizeError } from "../../../../utils/localize-error";

export function SessionCheckError({ error }: { error: string }) {
  const t = useTranslations("errors");

  return (
    <Alert status="danger">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{localizeError(t, error, "getUser")}</Alert.Title>
      </Alert.Content>
    </Alert>
  );
}
