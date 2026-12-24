"use client";

import { useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";
import { AuthPanel } from "../../../components/auth-panel";
import { SessionCheckError } from "../../../components/session-check-error";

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
    <div className="flex min-h-[100svh] w-full">
      <AuthPanel>
        <div className="flex w-[400px] max-w-full flex-col gap-6">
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
      </AuthPanel>
    </div>
  );
}
