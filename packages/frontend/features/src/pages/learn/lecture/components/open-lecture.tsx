"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, ChevronLeft, ChevronRight, PartyPopper } from "lucide-react";
import { Button, buttonVariants } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { Link, useRouter } from "@repo/frontend/i18n/navigation";
import { useCompleteLecture } from "../../../../api/hooks/learning/complete-lecture-hook";
import { useUndoLecture } from "../../../../api/hooks/learning/undo-lecture-hook";
import { useIsMounted } from "../../../../hooks/use-is-mounted";
import { useSubmitOnce } from "../../../../hooks/use-submit-once";
import type { LearnCourse } from "../../../../types/api/learn-course";
import type { CourseProgress } from "../../../../types/api/learning";
import {
  lecturePath,
  lectureState,
  placedLectures,
  type PlacedLecture,
} from "../../../../utils/course-lectures";
import { localizeError } from "../../../../utils/localize-error";
import { LectureBody } from "./lecture-body";

export function OpenLecture({
  course,
  lecture,
  progress,
}: {
  course: LearnCourse;
  lecture: PlacedLecture;
  progress: CourseProgress | undefined;
}) {
  const t = useTranslations("learning");
  const tErrors = useTranslations("errors");
  const router = useRouter();
  const complete = useCompleteLecture(course.id);
  const undo = useUndoLecture(course.id);
  const isMounted = useIsMounted();
  const [hasEnded, setHasEnded] = useState(false);
  const lectures = placedLectures(course);
  const index = lectures.findIndex(({ id }) => id === lecture.id);
  const previous = lectures[index - 1];
  const next = lectures[index + 1];
  const isDone = !!progress?.completed_lecture_ids.includes(lecture.id);
  const answer = complete.data ?? undo.data;

  const completeAndContinue = useSubmitOnce(async () => {
    undo.reset();
    const result = await complete.mutateAsync(lecture.id);
    if (!result.success || !next || !isMounted()) return;

    // A completed demo opens nothing, so what comes after it can still be locked.
    const target =
      lectureState(next, result.data) === "locked"
        ? result.data.next_lecture
        : next;
    if (target) router.push(lecturePath(course.id, target.id));
  });

  return (
    <>
      {progress?.percent === 100 && <Finished />}
      <LectureBody
        lectureId={lecture.id}
        poster={course.thumbnail.url}
        onEnded={() => setHasEnded(true)}
      >
        <div>
          <h1 className="text-2xl font-bold md:text-4xl wrap-anywhere">
            {lecture.title}
          </h1>
          <p className="text-muted mt-2 text-sm">
            {t("place", {
              module: lecture.moduleNumber,
              number: lecture.number,
              total: lecture.moduleSize,
            })}
          </p>
        </div>
      </LectureBody>
      {answer && !answer.success && (
        <ErrorAlert
          message={localizeError(tErrors, answer.error, "saveProgress")}
        />
      )}
      {progress && !isDone && hasEnded && (
        <p role="status" className="text-muted text-sm">
          {t("videoEnded")}
        </p>
      )}
      <div className="border-separator flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        {previous ? (
          <Link
            href={lecturePath(course.id, previous.id)}
            className={buttonVariants({ variant: "outline" })}
          >
            <ChevronLeft aria-hidden className="size-4 rtl:rotate-180" />
            {t("previous")}
          </Link>
        ) : (
          <span />
        )}
        <div className="flex flex-wrap items-center gap-2">
          {progress && isDone && (
            <>
              <span className="text-success flex items-center gap-1 text-sm">
                <Check aria-hidden className="size-4" />
                {t("completed")}
              </span>
              <Button
                variant="tertiary"
                isPending={undo.isPending}
                onPress={() => {
                  complete.reset();
                  undo.mutate(lecture.id);
                }}
              >
                {t("undo")}
              </Button>
            </>
          )}
          {progress && !isDone ? (
            <Button
              isPending={complete.isPending}
              onPress={() => void completeAndContinue(undefined)}
            >
              <Check aria-hidden className="size-4" />
              {next ? t("completeAndContinue") : t("markComplete")}
            </Button>
          ) : (
            next && (
              <Link
                href={lecturePath(course.id, next.id)}
                className={buttonVariants()}
              >
                {t("nextLecture")}
                <ChevronRight aria-hidden className="size-4 rtl:rotate-180" />
              </Link>
            )
          )}
        </div>
      </div>
    </>
  );
}

function Finished() {
  const t = useTranslations("learning");

  return (
    <div className="flex flex-wrap items-center gap-3 bg-highlight-soft rounded-2xl p-4">
      <PartyPopper aria-hidden className="text-accent size-6" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{t("finishedTitle")}</p>
        <p className="text-muted text-sm">{t("finishedBody")}</p>
      </div>
      <Link href="/my-courses" className={buttonVariants({ size: "sm" })}>
        {t("toMyCourses")}
      </Link>
    </div>
  );
}
