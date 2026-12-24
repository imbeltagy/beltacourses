"use client";

import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { AuthCard } from "../../../../components/auth-card";
import { AuthSwitchLink } from "../../../../components/auth-switch-link";
import { withQuery } from "../../../../utils/with-query";

export function RegisterCard({
  title,
  subtitle,
  redirectTo,
  onBack,
  children,
}: {
  title: string;
  subtitle: string;
  redirectTo: string | undefined;
  /** Without it there is no Back button. */
  onBack?: () => void;
  children: React.ReactNode;
}) {
  const t = useTranslations("auth.register");
  const tCommon = useTranslations("common");

  return (
    <div className="flex flex-col gap-6">
      {onBack && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="cursor-pointer self-start"
          onPress={onBack}
        >
          <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
          {tCommon("back")}
        </Button>
      )}

      <AuthCard title={title} subtitle={subtitle}>
        {children}
        <AuthSwitchLink
          question={t("haveAccount")}
          label={t("loginInstead")}
          href={withQuery("/login", { redirect_to: redirectTo })}
        />
      </AuthCard>
    </div>
  );
}
