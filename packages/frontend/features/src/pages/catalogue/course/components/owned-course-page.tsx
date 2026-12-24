"use client";

import { useTranslations } from "next-intl";
import { buttonVariants, Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { Link } from "@repo/frontend/i18n/navigation";
import { useGetCourseProgress } from "../../../../api/hooks/learning/get-course-progress-hook";
import { CourseProgressBar } from "../../../../components/course-progress-bar";
import type { LearnCourse } from "../../../../types/api/learn-course";
import type { CourseProgress } from "../../../../types/api/learning";
import { errorCode } from "../../../../utils/action-error";
import { lecturePath, placedLectures } from "../../../../utils/course-lectures";
import { localizeError } from "../../../../utils/localize-error";
import { withQuery } from "../../../../utils/with-query";
import { CourseCrumbs } from "./course-crumbs";
import { CourseOutline } from "./course-outline";
import { CourseOwner } from "./course-owner";
import { ManageCourse } from "./manage-course";

/** The course for someone who has it: the owner with their progress, or its writer. */
export function OwnedCoursePage({
  course,
  isOwner,
}: {
  course: LearnCourse;
  isOwner: boolean;
}) {
  const tErrors = useTranslations("errors");
  const { data: progress, error } = useGetCourseProgress(course.id, {
    enabled: isOwner,
  });
  const code = errorCode(error);

  return (
    <>
      <CourseCrumbs title={course.title} />
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <div>
            <h1 className="text-3xl font-bold wrap-anywhere">{course.title}</h1>
            <p className="text-muted mt-2 wrap-anywhere">
              {course.description}
            </p>
          </div>
          {code && (
            <ErrorAlert message={localizeError(tErrors, code, "getCourse")} />
          )}
          <CourseOutline
            courseId={course.id}
            modules={course.modules}
            progress={progress}
          />
          <CourseOwner course={course} />
        </div>
        <aside className="order-first flex flex-col gap-3 rounded-2xl border p-4 lg:order-none">
          {!isOwner ? (
            <ManageCourse courseId={course.id} />
          ) : progress ? (
            <ProgressSummary course={course} progress={progress} />
          ) : (
            !code && <Skeleton className="h-32 w-full" />
          )}
        </aside>
      </div>
    </>
  );
}

function ProgressSummary({
  course,
  progress: { percent, next_lecture },
}: {
  course: LearnCourse;
  progress: CourseProgress;
}) {
  const t = useTranslations("learning");
  const [first] = placedLectures(course);
  const target = next_lecture?.id ?? first?.id;

  return (
    <>
      <p className="text-xl font-bold">{t("percent", { percent })}</p>
      <CourseProgressBar percent={percent} label={t("progress")} />
      {next_lecture && (
        <p className="text-muted text-sm wrap-anywhere">
          {t("next", { title: next_lecture.title })}
        </p>
      )}
      {target && (
        <Link
          href={lecturePath(course.id, target)}
          className={buttonVariants({ fullWidth: true })}
        >
          {percent === 0
            ? t("start")
            : percent === 100
              ? t("review")
              : t("continueLearning")}
        </Link>
      )}
      <Link
        href={withQuery("/purchases", { search: course.title })}
        className={buttonVariants({ variant: "tertiary", size: "sm" })}
      >
        {t("viewPurchase")}
      </Link>
    </>
  );
}
