"use client";

import { useTranslations } from "next-intl";
import { Link } from "@repo/frontend/i18n/navigation";

export function ForgotPasswordLink() {
  const t = useTranslations("auth.forgotPassword");

  return (
    <Link
      href="/forgot-password"
      className="text-primary self-end text-sm font-medium hover:underline"
    >
      {t("title")}
    </Link>
  );
}
