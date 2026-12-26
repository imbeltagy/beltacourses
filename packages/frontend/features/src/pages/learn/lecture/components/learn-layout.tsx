"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft, List, Lock } from "lucide-react";
import { Button, buttonVariants, Drawer } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { CourseProgressBar } from "../../../../components/course-progress-bar";
import { NARROW_PAGE_WIDTH } from "../../../../configs/page-width";
import type { LearnCourse } from "../../../../types/api/learn-course";
import type { CourseProgress } from "../../../../types/api/learning";
import {
  lecturePath,
  lectureState,
  lectureToUnlock,
  type PlacedLecture,
} from "../../../../utils/course-lectures";
import { LectureNav } from "./lecture-nav";
import { OpenLecture } from "./open-lecture";

export function LearnLayout({
  course,
  lecture,
  progress,
}: {
  course: LearnCourse;
  lecture: PlacedLecture;
  /** `undefined` for a writer, who sees everything and completes nothing. */
  progress: CourseProgress | undefined;
}) {
  const t = useTranslations("learning");
  const [isOutlineOpen, setIsOutlineOpen] = useState(false);
  const isLocked = progress && lectureState(lecture, progress) === "locked";
  const nav = { course, activeId: lecture.id, progress };

  return (
    <>
      <CourseBar course={course} progress={progress} />
      <div
        className={`mx-auto w-full flex-1 gap-8 px-4 pt-6 pb-16 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:pt-8 xl:grid-cols-[minmax(0,1fr)_22rem] ${NARROW_PAGE_WIDTH}`}
      >
        <main className="flex min-w-0 flex-col gap-6">
          <Button
            variant="outline"
            className="self-start lg:hidden"
            onPress={() => setIsOutlineOpen(true)}
          >
            <List aria-hidden className="size-4" />
            {t("outline")}
          </Button>
          {isLocked ? (
            <Locked
              courseId={course.id}
              blocker={lectureToUnlock(course, lecture, progress)}
            />
          ) : (
            <OpenLecture
              key={lecture.id}
              course={course}
              lecture={lecture}
              progress={progress}
            />
          )}
        </main>
        <aside className="sticky top-6 max-h-[calc(100svh-3rem)] self-start overflow-y-auto rounded-2xl max-lg:hidden">
          <LectureNav {...nav} />
        </aside>
      </div>
      <Drawer.Backdrop isOpen={isOutlineOpen} onOpenChange={setIsOutlineOpen}>
        <Drawer.Content placement="bottom">
          <Drawer.Dialog aria-label={t("outline")}>
            <Drawer.CloseTrigger aria-label={t("closeOutline")} />
            <Drawer.Body className="text-foreground">
              <LectureNav {...nav} onPick={() => setIsOutlineOpen(false)} />
            </Drawer.Body>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </>
  );
}

function CourseBar({
  course,
  progress,
}: {
  course: LearnCourse;
  progress: CourseProgress | undefined;
}) {
  const t = useTranslations("learning");

  return (
    <div className="bg-secondary border-b">
      <div
        className={`mx-auto flex min-h-14 flex-wrap items-center justify-between gap-x-8 gap-y-2 px-4 py-3 text-sm sm:px-6 ${NARROW_PAGE_WIDTH}`}
      >
        <Link
          href={`/courses/${course.id}`}
          className="hover:text-accent flex min-w-0 items-center gap-3 font-semibold"
        >
          <ArrowLeft aria-hidden className="size-4 shrink-0 rtl:rotate-180" />
          <span className="wrap-anywhere">{course.title}</span>
        </Link>
        {progress && (
          <div className="flex items-center gap-4 max-sm:w-full">
            <p className="text-muted whitespace-nowrap">
              {t("percent", { percent: progress.percent })}
            </p>
            <div className="sm:w-60 max-sm:flex-1">
              <CourseProgressBar
                percent={progress.percent}
                label={t("progress")}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Locked({
  courseId,
  blocker,
}: {
  courseId: string;
  blocker: PlacedLecture | undefined;
}) {
  const t = useTranslations("learning");

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border px-4 py-12 text-center">
      <Lock aria-hidden className="text-muted size-7" />
      <h1 className="text-lg font-semibold">{t("lockedTitle")}</h1>
      {blocker && (
        <>
          <p className="text-muted text-sm wrap-anywhere">
            {t("lockedBody", { title: blocker.title })}
          </p>
          <Link
            href={lecturePath(courseId, blocker.id)}
            className={buttonVariants()}
          >
            {t("goTo", { title: blocker.title })}
          </Link>
        </>
      )}
    </div>
  );
}
