"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { List, Lock } from "lucide-react";
import { Button, buttonVariants, Drawer } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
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
    <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="hidden border-e p-4 lg:block">
        <LectureNav {...nav} />
      </aside>
      <main className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-5 px-4 py-6 sm:px-6">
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
