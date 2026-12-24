"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { AuthCard } from "../../../../components/auth-card";
import { ResetLinkSent } from "../../../../components/reset-link-sent";
import { ForgotPasswordForm } from "./forgot-password-form";

export function ForgotPasswordContent({
  redirectTo,
}: {
  redirectTo: string | undefined;
}) {
  const t = useTranslations("auth.forgotPassword");
  const [sent, setSent] = useState(false);

  if (sent) return <ResetLinkSent redirectTo={redirectTo} />;

  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      <ForgotPasswordForm
        redirectTo={redirectTo}
        onSent={() => setSent(true)}
      />
    </AuthCard>
  );
}
