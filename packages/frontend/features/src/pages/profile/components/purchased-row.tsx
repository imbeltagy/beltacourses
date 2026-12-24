"use client";

import { useTranslations } from "next-intl";
import { BookOpen } from "lucide-react";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { useListOwnedRow } from "../../../api/hooks/learning/list-owned-row-hook";
import { useByline } from "../../../hooks/use-byline";
import { searchPath } from "../../../utils/search-query";
import { CourseRow } from "./course-row";
import { RowCard } from "./row-card";

export function PurchasedRow() {
  const t = useTranslations("profile.courses");
  const byline = useByline();
  const list = useListOwnedRow();

  return (
    <CourseRow
      title={t("purchased")}
      href="/my-courses"
      list={list}
      renderCard={(course) => (
        <RowCard
          course={course}
          href={`/courses/${course.id}`}
          subtitle={byline(course)}
        >
          {course.progress_percent === 0
            ? t("notStarted")
            : t("percentComplete", { percent: course.progress_percent })}
        </RowCard>
      )}
      empty={{
        icon: BookOpen,
        title: t("purchasedEmptyTitle"),
        body: t("purchasedEmptyBody"),
        action: (
          <Link
            href={searchPath({ types: ["courses"] })}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {t("browse")}
          </Link>
        ),
      }}
    />
  );
}
