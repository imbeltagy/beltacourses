"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@repo/frontend/ui";
import { Link, usePathname } from "@repo/frontend/i18n/navigation";
import { withQuery } from "../../../utils/with-query";

export function GuestLinks() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const query = { redirect_to: search ? `${pathname}?${search}` : pathname };

  return (
    <>
      <Link
        href={withQuery("/login", query)}
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className: "max-sm:px-2 max-sm:text-xs",
        })}
      >
        {t("logIn")}
      </Link>
      <Link
        href={withQuery("/register", query)}
        className={buttonVariants({
          size: "sm",
          className: "max-sm:px-2 max-sm:text-xs",
        })}
      >
        {t("signUp")}
      </Link>
    </>
  );
}
