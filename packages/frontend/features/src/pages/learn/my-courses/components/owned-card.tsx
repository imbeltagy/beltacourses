"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { buttonVariants, Card } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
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
    <Card className="h-full gap-0 overflow-hidden rounded-2xl border p-0 shadow-none">
      <Image
        unoptimized
        width={384}
        height={216}
        src={course.thumbnail.url}
        alt=""
        className="aspect-video w-full object-cover"
      />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-semibold wrap-anywhere">
          <Link href={`/courses/${course.id}`} className="hover:text-accent">
            {course.title}
          </Link>
        </h3>
        <p className="text-muted text-xs wrap-anywhere">{byline(course)}</p>
        <div className="mt-auto flex flex-col gap-1 pt-2">
          <CourseProgressBar percent={percent} label={t("progress")} />
          <p className="text-muted text-xs">{t("percent", { percent })}</p>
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
      </div>
    </Card>
  );
}
