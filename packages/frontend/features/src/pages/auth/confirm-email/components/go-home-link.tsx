"use client";

import { useTranslations } from "next-intl";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";

export function GoHomeLink() {
  const t = useTranslations("common");

  return (
    <Link
      href="/"
      className={buttonVariants({
        variant: "primary",
        size: "lg",
        fullWidth: true,
      })}
    >
      {t("goHome")}
    </Link>
  );
}
