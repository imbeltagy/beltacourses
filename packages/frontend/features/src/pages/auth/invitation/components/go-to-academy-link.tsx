"use client";

import { useTranslations } from "next-intl";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";

export function GoToAcademyLink({ academyId }: { academyId: string }) {
  const t = useTranslations("invitation.accepted");

  return (
    <Link
      href={`/academies/${academyId}`}
      className={buttonVariants({
        variant: "primary",
        size: "lg",
        fullWidth: true,
      })}
    >
      {t("submit")}
    </Link>
  );
}
