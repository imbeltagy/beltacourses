"use client";

import { useTranslations } from "next-intl";
import { BookOpen } from "lucide-react";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { AuthCard } from "../../../../components/auth-card";
import { IconBox } from "../../../../components/icon-box";

export function CourseUnavailable({
  reason,
}: {
  reason: "notFound" | "forbidden";
}) {
  const t = useTranslations(`courses.${reason}`);
  const tCourses = useTranslations("courses.details");

  return (
    <div className="flex justify-center py-6">
      <AuthCard
        icon={
          <IconBox>
            <BookOpen className="text-primary size-6" />
          </IconBox>
        }
        title={t("title")}
        subtitle={t("subtitle")}
      >
        <Link
          href="/teaching"
          className={buttonVariants({ className: "w-full" })}
        >
          {tCourses("backToTeaching")}
        </Link>
      </AuthCard>
    </div>
  );
}
