"use client";

import { useTranslations } from "next-intl";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";

export function BackToLoginLink() {
  const t = useTranslations("auth.forgotPassword");

  return (
    <Link
      href="/login"
      className={buttonVariants({
        variant: "outline",
        size: "lg",
        fullWidth: true,
      })}
    >
      {t("backToLogin")}
    </Link>
  );
}
