"use client";

import { useTranslations } from "next-intl";
import { Link } from "@repo/frontend/i18n/navigation";
import { withQuery } from "../../utils/with-query";

export function ForgotPasswordLink({
  redirectTo,
}: {
  redirectTo: string | undefined;
}) {
  const t = useTranslations("auth.forgotPassword");

  return (
    <Link
      href={withQuery("/forgot-password", { redirect_to: redirectTo })}
      className="text-primary self-end text-sm font-medium hover:underline"
    >
      {t("title")}
    </Link>
  );
}
