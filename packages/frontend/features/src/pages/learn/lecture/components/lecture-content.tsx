"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { useGetCourseProgress } from "../../../../api/hooks/learning/get-course-progress-hook";
import { useGetCourseViewer } from "../../../../api/hooks/learning/get-course-viewer-hook";
import { useLearnCourse } from "../../../../api/hooks/learning/use-learn-course";
import { NotPublic, PublicResult } from "../../../../components/public-result";
import { useIsSignedIn } from "../../../../components/session";
import type { LearnCourse } from "../../../../types/api/learn-course";
import { placedLectures } from "../../../../utils/course-lectures";
import { LearnLayout } from "./learn-layout";
import { VisitorLecture } from "./visitor-lecture";

export function LectureContent({
  courseId,
  lectureId,
}: {
  courseId: string | undefined;
  lectureId: string | undefined;
}) {
  if (!courseId || !lectureId) return <NotPublic kind="course" />;

  return <Found courseId={courseId} lectureId={lectureId} />;
}

function Found({
  courseId,
  lectureId,
}: {
  courseId: string;
  lectureId: string;
}) {
  const query = useLearnCourse(courseId);

  return (
    <PublicResult kind="course" query={query}>
      {(course) => <Access course={course} lectureId={lectureId} />}
    </PublicResult>
  );
}

/** Owners learn, writers look through, and everyone else gets the demos. */
function Access({
  course,
  lectureId,
}: {
  course: LearnCourse;
  lectureId: string;
}) {
  const t = useTranslations("learning");
  const isSignedIn = useIsSignedIn();
  const viewer = useGetCourseViewer(course.id, { enabled: isSignedIn });
  const isOwner = !!viewer.data?.owned;
  const progress = useGetCourseProgress(course.id, { enabled: isOwner });
  const lecture = placedLectures(course).find(({ id }) => id === lectureId);

  if (!lecture) {
    return <p className="text-muted p-10 text-center">{t("noLecture")}</p>;
  }
  if (isSignedIn && viewer.isPending) return <Loading />;
  if (!viewer.data?.can_watch) {
    return <VisitorLecture course={course} lecture={lecture} />;
  }
  if (isOwner && !progress.data && !progress.isError) return <Loading />;

  return (
    <LearnLayout
      course={course}
      lecture={lecture}
      progress={isOwner ? progress.data : undefined}
    />
  );
}

const Loading = () => <Skeleton className="m-6 h-96" />;
