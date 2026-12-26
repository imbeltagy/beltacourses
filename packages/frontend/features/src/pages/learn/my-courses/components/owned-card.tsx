"use client";

import { useTranslations } from "next-intl";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { CourseCardFrame } from "../../../../components/course-card/course-card-frame";
import { CourseProgressBar } from "../../../../components/course-progress-bar";
import { useByline } from "../../../../hooks/use-byline";
import type { OwnedCourse } from "../../../../types/api/learning";
import { lecturePath } from "../../../../utils/course-lectures";

export function OwnedCard({ course }: { course: OwnedCourse }) {
  const t = useTranslations("learning");
  const byline = useByline();
  const { progress_percent: percent, next_lecture: next } = course;
  const isFinished = percent === 100;
  const href =
    next && !isFinished
      ? lecturePath(course.id, next.id)
      : `/courses/${course.id}`;
  const action = isFinished
    ? t("review")
    : percent === 0
      ? t("start")
      : t("continue");

  return (
    <CourseCardFrame
      course={course}
      href={`/courses/${course.id}`}
      subtitle={byline(course)}
    >
      <div className="mt-auto flex items-center gap-4 pt-3 pb-3">
        <CourseProgressBar percent={percent} label={t("progress")} />
        <p className="text-muted text-xs whitespace-nowrap">
          {t("percent", { percent })}
        </p>
      </div>
      <Link
        href={href}
        aria-label={t("actionNamed", { action, title: course.title })}
        className={buttonVariants({
          variant: isFinished ? "outline" : "primary",
          fullWidth: true,
        })}
      >
        {action}
      </Link>
    </CourseCardFrame>
  );
}
