"use client";

import { useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";
import { SessionCheckError } from "../../../components/session-check-error";
import { AuthLayout } from "../../auth-layout";

export function CheckFailed({
  error,
  retry,
  isRetrying,
}: {
  error: string;
  retry: () => void;
  isRetrying: boolean;
}) {
  const t = useTranslations("common");

  return (
    <AuthLayout>
      <div className="flex w-full flex-col gap-6">
        <SessionCheckError error={error} />
        <Button
          className="w-full cursor-pointer"
          isPending={isRetrying}
          onPress={retry}
          size="lg"
          variant="primary"
        >
          {t("tryAgain")}
        </Button>
      </div>
    </AuthLayout>
  );
}
