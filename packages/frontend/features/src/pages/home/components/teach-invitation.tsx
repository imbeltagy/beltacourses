"use client";

import { useTranslations } from "next-intl";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { useIsSignedIn } from "../../../components/session";
import { withQuery } from "../../../utils/with-query";

export function TeachInvitation() {
  const t = useTranslations("home");

  if (useIsSignedIn()) return null;

  return (
    <section className="flex flex-col items-center gap-4 px-4 py-16 text-center md:py-20">
      <h2 className="text-3xl font-bold md:text-4xl">{t("teachTitle")}</h2>
      <p className="text-muted">{t("teachBody")}</p>
      <Link
        href={withQuery("/register", { role: "teacher" })}
        className={buttonVariants({ className: "button--highlight mt-2" })}
      >
        {t("startTeaching")}
      </Link>
    </section>
  );
}
