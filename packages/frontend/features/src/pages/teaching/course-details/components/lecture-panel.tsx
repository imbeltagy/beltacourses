"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { useGetLecture } from "../../../../api/hooks/courses/get-lecture-hook";
import type { CourseDetails } from "../../../../types/api/courses";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { LectureEditor } from "./lecture-editor";
import { LectureView } from "./lecture-view";

/** Without a `lectureId` it is a new lecture of `moduleId`. */
export function LecturePanel({
  course,
  lectureId,
  moduleId,
}: {
  course: CourseDetails;
  lectureId?: string;
  moduleId?: string;
}) {
  if (!lectureId) {
    return (
      moduleId && (
        <LectureEditor
          courseId={course.id}
          moduleId={moduleId}
          needsBody={course.status === "published"}
        />
      )
    );
  }

  return <SavedLecture course={course} lectureId={lectureId} />;
}

function SavedLecture({
  course,
  lectureId,
}: {
  course: CourseDetails;
  lectureId: string;
}) {
  const tErrors = useTranslations("errors");
  const { data, error, isFetchedAfterMount } = useGetLecture(lectureId);
  const code = errorCode(error);

  if (code && !data) {
    return <ErrorAlert message={localizeError(tErrors, code, "getLecture")} />;
  }
  // The editor takes its starting values once, so it waits for a fresh copy.
  if (!data || !isFetchedAfterMount) {
    return <Skeleton className="h-96 w-full" />;
  }

  return course.permissions.includes("courses:update") ? (
    <LectureEditor
      courseId={course.id}
      moduleId={data.module_id}
      lecture={data}
      needsBody={course.status === "published"}
    />
  ) : (
    <LectureView lecture={data} />
  );
}
