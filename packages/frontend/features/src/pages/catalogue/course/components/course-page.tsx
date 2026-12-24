"use client";

import { useTranslations } from "next-intl";
import { MarkdownView } from "@repo/frontend/components/markdown-view";
import type { CatalogueCourseDetails } from "../../../../types/api/catalogue";
import type { CourseViewer } from "../../../../types/api/learning";
import { CourseCrumbs } from "./course-crumbs";
import { CourseSummary } from "./course-summary";
import { CourseOutline } from "./course-outline";
import { CourseOwner } from "./course-owner";

export function CoursePage({
  course,
  viewer,
}: {
  course: CatalogueCourseDetails;
  /** `null` for a guest. */
  viewer: CourseViewer | null;
}) {
  const t = useTranslations("catalogue");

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
          <CourseOwner course={course} />
          {course.introduction && (
            <section>
              <h2 className="mb-3 text-xl font-semibold">{t("about")}</h2>
              <MarkdownView>{course.introduction}</MarkdownView>
            </section>
          )}
          <CourseOutline courseId={course.id} modules={course.modules} />
        </div>
        <CourseSummary course={course} viewer={viewer} />
      </div>
    </>
  );
}
