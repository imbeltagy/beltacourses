"use client";

import { useTranslations } from "next-intl";
import { TriangleAlert } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { AuthCard } from "../auth-card";
import { IconBox } from "../icon-box";

export function RequestFailed({
  title,
  subtitle,
  message,
  retry,
  isRetrying = false,
  children,
}: {
  title: string;
  subtitle: string;
  /** Left out while the error is unknown, such as during a retry. */
  message: string | undefined;
  retry: () => void;
  isRetrying?: boolean;
  /** Other ways out, below "Try again". */
  children?: React.ReactNode;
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
      {message && <ErrorAlert message={message} />}
      <Button
        className="w-full cursor-pointer"
        isPending={isRetrying}
        onPress={retry}
        size="lg"
        variant="primary"
      >
        {t("tryAgain")}
      </Button>
      {children}
    </AuthCard>
  );
}
