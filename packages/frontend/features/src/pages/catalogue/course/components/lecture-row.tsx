"use client";

import { useTranslations } from "next-intl";
import { CircleCheck, FileText, Lock, Play } from "lucide-react";
import { StatusBadge } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { cn } from "@repo/frontend/utils";
import type { CatalogueLecture } from "../../../../types/api/catalogue";
import {
  lecturePath,
  type LectureState,
} from "../../../../utils/course-lectures";

/** A lecture that may be opened is a link: the demos, and for the owner what is unlocked. */
export function LectureRow({
  courseId,
  lecture,
  state,
}: {
  courseId: string;
  lecture: CatalogueLecture;
  state?: LectureState;
}) {
  const t = useTranslations("catalogue");
  const Icon =
    state === "done"
      ? CircleCheck
      : state === "locked"
        ? Lock
        : lecture.has_video
          ? Play
          : FileText;
  const canOpen = state ? state !== "locked" : lecture.is_demo;
  const label = (
    <>
      <Icon
        aria-hidden
        className={cn(
          "size-4 shrink-0",
          state === "done" ? "text-success" : "text-accent",
          state === "locked" && "text-muted",
        )}
      />
      <span className="min-w-0 flex-1 text-start wrap-anywhere">
        {lecture.title}
      </span>
      {(state === "done" || state === "locked") && (
        <span className="sr-only">{t(state)}</span>
      )}
      {state === "current" && <StatusBadge>{t("upNext")}</StatusBadge>}
      {!state && lecture.is_demo && (
        <StatusBadge variant="soft-warning">{t("freeDemo")}</StatusBadge>
      )}
      <span className="text-muted text-sm">
        {lecture.has_video ? t("video") : t("text")}
      </span>
    </>
  );
  const row =
    "text-foreground flex items-center gap-3 px-5 py-3.5 text-sm sm:ps-13";

  if (!canOpen) {
    return <li className={cn(row, state && "text-muted")}>{label}</li>;
  }

  return (
    <li>
      <Link
        href={lecturePath(courseId, lecture.id)}
        className={cn(
          row,
          "hover:bg-secondary outline-focus -outline-offset-2",
          !state && "text-accent",
        )}
      >
        {label}
      </Link>
    </li>
  );
}
