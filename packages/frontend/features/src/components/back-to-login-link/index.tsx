"use client";

import { useTranslations } from "next-intl";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { withQuery } from "../../utils/with-query";

export function BackToLoginLink({
  redirectTo,
}: {
  redirectTo: string | undefined;
}) {
  const t = useTranslations("auth.forgotPassword");

  return (
    <Link
      href={withQuery("/login", { redirect_to: redirectTo })}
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
