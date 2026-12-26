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
    <section className="bg-brand text-brand-foreground mb-8 flex flex-wrap items-center gap-x-9 gap-y-5 rounded-2xl p-5 [--focus:var(--highlight)] sm:p-7">
      <Image
        unoptimized
        width={320}
        height={180}
        src={course.thumbnail.url}
        alt=""
        className="aspect-video w-full rounded-xl object-cover md:w-64 lg:w-80"
      />
      <div className="flex min-w-60 flex-1 flex-col gap-2">
        <h2 className="text-2xl font-semibold wrap-anywhere">{next.title}</h2>
        <p className="text-brand-muted text-sm wrap-anywhere">{course.title}</p>
        <div className="mt-3 flex max-w-md items-center gap-4">
          <CourseProgressBar
            percent={course.progress_percent}
            label={t("progress")}
            tone="brand"
          />
          <p className="text-brand-muted text-sm whitespace-nowrap">
            {t("percent", { percent: course.progress_percent })}
          </p>
        </div>
      </div>
      <Link
        href={lecturePath(course.id, next.id)}
        aria-label={t("actionNamed", {
          action: t("continue"),
          title: next.title,
        })}
        className={buttonVariants({ className: "button--highlight" })}
      >
        {t("continue")}
      </Link>
    </section>
  );
}
