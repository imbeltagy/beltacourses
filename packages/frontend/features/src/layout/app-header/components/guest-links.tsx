"use client";

import { useTranslations } from "next-intl";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { useGuestPaths } from "../../../hooks/use-guest-paths";

export function GuestLinks() {
  const t = useTranslations("nav");
  const { login, register } = useGuestPaths();

  return (
    <>
      <Link
        href={login}
        className={buttonVariants({
          variant: "ghost",
          className: "max-sm:px-2 max-sm:text-xs",
        })}
      >
        {t("logIn")}
      </Link>
      <Link
        href={register}
        className={buttonVariants({
          className: "max-sm:px-2 max-sm:text-xs",
        })}
      >
        {t("signUp")}
      </Link>
    </>
  );
}
