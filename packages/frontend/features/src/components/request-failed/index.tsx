"use client";

import { useTranslations } from "next-intl";
import { TriangleAlert } from "lucide-react";
import { Alert, Button } from "@repo/frontend/ui";
import { AuthCard } from "../auth-card";
import { IconBox } from "../icon-box";

export function RequestFailed({
  title,
  subtitle,
  message,
  retry,
}: {
  title: string;
  subtitle: string;
  message: string;
  retry: () => void;
}) {
  const t = useTranslations("common");

  return (
    <AuthCard
      icon={
        <IconBox>
          <TriangleAlert className="text-warning size-6" />
        </IconBox>
      }
      title={title}
      subtitle={subtitle}
    >
      <Alert status="danger">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>{message}</Alert.Title>
        </Alert.Content>
      </Alert>
      <Button
        className="w-full cursor-pointer"
        onPress={retry}
        size="lg"
        variant="primary"
      >
        {t("tryAgain")}
      </Button>
    </AuthCard>
  );
}
