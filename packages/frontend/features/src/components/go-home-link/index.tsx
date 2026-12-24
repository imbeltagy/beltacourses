"use client";

import { useTranslations } from "next-intl";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";

export function GoHomeLink({
  variant = "primary",
}: {
  variant?: "primary" | "outline";
}) {
  const t = useTranslations("common");

  return (
    <Link
      href="/"
      className={buttonVariants({ variant, size: "lg", fullWidth: true })}
    >
      {t("goHome")}
    </Link>
  );
}
