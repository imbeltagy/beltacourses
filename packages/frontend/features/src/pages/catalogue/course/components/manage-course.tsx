"use client";

import { useTranslations } from "next-intl";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";

export function ManageCourse({ courseId }: { courseId: string }) {
  const t = useTranslations("learning");

  return (
    <div className="flex flex-col gap-2">
      <p className="text-muted text-sm">{t("youRun")}</p>
      <Link
        href={`/teaching/${courseId}`}
        className={buttonVariants({ fullWidth: true })}
      >
        {t("manage")}
      </Link>
    </div>
  );
}
