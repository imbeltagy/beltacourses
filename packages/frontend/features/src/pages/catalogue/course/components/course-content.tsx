"use client";

import { useGetCourseViewer } from "../../../../api/hooks/learning/get-course-viewer-hook";
import { useLearnCourse } from "../../../../api/hooks/learning/use-learn-course";
import { NotPublic, PublicResult } from "../../../../components/public-result";
import { useIsSignedIn } from "../../../../components/session";
import { Skeleton } from "@repo/frontend/ui";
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
        // Without the answer a buy button could flash at an owner.
        if (isSignedIn && viewer.isPending) {
          return <Skeleton className="h-64 w-full" />;
        }
        // Only those who may read a course that is not public get it at all.
        return viewer.data?.owned || !("has_intro_video" in course) ? (
          <OwnedCoursePage course={course} isOwner={!!viewer.data?.owned} />
        ) : (
          <CoursePage course={course} canWatch={!!viewer.data?.can_watch} />
        );
      }}
    </PublicResult>
  );
}
