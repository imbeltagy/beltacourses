"use client";

import { useTranslations } from "next-intl";
import { TriangleAlert } from "lucide-react";
import { Alert, Button } from "@repo/frontend/ui";
import { AuthCard } from "../../../../components/auth-card";
import { IconBox } from "../../../../components/icon-box";
import { localizeError } from "../../../../utils/localize-error";

export function ConfirmEmailFailed({
  error,
  retry,
}: {
  error: string;
  retry: () => void;
}) {
  const t = useTranslations("emailConfirmation.failed");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");

  return (
    <AuthCard
      icon={
        <IconBox>
          <TriangleAlert className="text-warning size-6" />
        </IconBox>
      }
      title={t("title")}
      subtitle={t("subtitle")}
    >
      <Alert status="danger">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>
            {localizeError(tErrors, error, "confirmEmail")}
          </Alert.Title>
        </Alert.Content>
      </Alert>
      <Button
        className="w-full cursor-pointer"
        onPress={retry}
        size="lg"
        variant="primary"
      >
        {tCommon("tryAgain")}
      </Button>
    </AuthCard>
  );
}
