"use client";

import { useTranslations } from "next-intl";
import { MarkdownView } from "@repo/frontend/components/markdown-view";
import type { CatalogueCourseDetails } from "../../../../types/api/catalogue";
import type { CourseViewer } from "../../../../types/api/learning";
import { CourseLayout } from "./course-layout";
import { CourseOutline } from "./course-outline";
import { CourseSummary } from "./course-summary";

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
    <CourseLayout
      course={course}
      aside={<CourseSummary course={course} viewer={viewer} />}
    >
      {course.introduction && (
        <section>
          <h2 className="mb-4 text-2xl font-semibold">{t("about")}</h2>
          <MarkdownView>{course.introduction}</MarkdownView>
        </section>
      )}
      <CourseOutline courseId={course.id} modules={course.modules} />
    </CourseLayout>
  );
}
