"use client";

import { useGetCourseViewer } from "../../../../api/hooks/learning/get-course-viewer-hook";
import { useLearnCourse } from "../../../../api/hooks/learning/use-learn-course";
import { NotPublic, PublicResult } from "../../../../components/public-result";
import type { CourseViewer } from "../../../../types/api/learning";
import { useIsSignedIn } from "../../../../components/session";
import { NARROW_PAGE_WIDTH } from "../../../../configs/page-width";
import { CoursePage } from "./course-page";
import { OwnedCoursePage } from "./owned-course-page";

export function CourseContent({ id }: { id: string | undefined }) {
  return (
    <main className={`mx-auto w-full px-4 py-8 sm:px-6 ${NARROW_PAGE_WIDTH}`}>
      {id ? <Found id={id} /> : <NotPublic kind="course" />}
    </main>
  );
}

function Found({ id }: { id: string }) {
  const isSignedIn = useIsSignedIn();
  const query = useLearnCourse(id);
  const viewer = useGetCourseViewer(id, { enabled: isSignedIn });

  return (
    <PublicResult kind="course" query={query}>
      {(course) => {
        const show = (viewer: CourseViewer | null) =>
          // Only those who may read a course that is not public get it at all.
          viewer?.owned || !("has_intro_video" in course) ? (
            <OwnedCoursePage course={course} viewer={viewer} />
          ) : (
            <CoursePage course={course} viewer={viewer} />
          );

        // Without the answer an owner would be offered to buy.
        return isSignedIn ? (
          <PublicResult kind="course" query={viewer}>
            {show}
          </PublicResult>
        ) : (
          show(null)
        );
      }}
    </PublicResult>
  );
}
