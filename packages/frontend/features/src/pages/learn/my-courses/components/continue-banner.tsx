"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { CourseProgressBar } from "../../../../components/course-progress-bar";
import type { OwnedCourse } from "../../../../types/api/learning";
import { lecturePath } from "../../../../utils/course-lectures";

export function ContinueBanner({ course }: { course: OwnedCourse }) {
  const t = useTranslations("learning");
  const next = course.next_lecture;
  if (!next) return null;

  return (
    <div className="bg-accent-soft mb-4 flex flex-wrap items-center gap-4 rounded-2xl p-4">
      <Image
        unoptimized
        width={160}
        height={90}
        src={course.thumbnail.url}
        alt=""
        className="aspect-video w-40 rounded-xl object-cover max-sm:w-full"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="font-semibold wrap-anywhere">
          {t("continueNamed", { title: next.title })}
        </p>
        <p className="text-muted text-xs wrap-anywhere">{course.title}</p>
        <CourseProgressBar
          percent={course.progress_percent}
          label={t("progress")}
        />
      </div>
      <Link href={lecturePath(course.id, next.id)} className={buttonVariants()}>
        {t("continue")}
      </Link>
    </div>
  );
}
