"use client";

import { useTranslations } from "next-intl";
import { CircleCheck, Lock, Play } from "lucide-react";
import { Link } from "@repo/frontend/i18n/navigation";
import { cn } from "@repo/frontend/utils";
import { CourseProgressBar } from "../../../../components/course-progress-bar";
import type { LearnCourse } from "../../../../types/api/learn-course";
import type { CourseProgress } from "../../../../types/api/learning";
import {
  lecturePath,
  lectureState,
  type LectureState,
} from "../../../../utils/course-lectures";

/** The course beside a lecture: what is done, what is open and what is locked. */
export function LectureNav({
  course,
  activeId,
  progress,
  onPick,
}: {
  course: LearnCourse;
  activeId: string;
  progress: CourseProgress | undefined;
  /** A lecture was chosen, so a drawer can close. */
  onPick?: () => void;
}) {
  const t = useTranslations("learning");
  const tCatalogue = useTranslations("catalogue");

  return (
    <nav aria-label={tCatalogue("content")} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Link
          href={`/courses/${course.id}`}
          className="hover:text-accent font-semibold wrap-anywhere"
        >
          {course.title}
        </Link>
        {progress && (
          <>
            <CourseProgressBar
              percent={progress.percent}
              label={t("progress")}
            />
            <p className="text-muted text-xs">
              {t("percent", { percent: progress.percent })}
            </p>
          </>
        )}
      </div>
      {course.modules.map((module, index) => (
        <div key={module.id}>
          <p className="text-muted mb-1 text-xs wrap-anywhere">
            {tCatalogue("moduleTitle", {
              number: index + 1,
              title: module.title,
            })}
          </p>
          <ul className="flex flex-col gap-1">
            {module.lectures.map((lecture) => (
              <NavItem
                key={lecture.id}
                href={lecturePath(course.id, lecture.id)}
                title={lecture.title}
                state={progress ? lectureState(lecture, progress) : "open"}
                isActive={lecture.id === activeId}
                onPick={onPick}
              />
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function NavItem({
  href,
  title,
  state,
  isActive,
  onPick,
}: {
  href: string;
  title: string;
  state: LectureState;
  isActive: boolean;
  onPick?: () => void;
}) {
  const t = useTranslations("catalogue");
  const Icon =
    state === "done" ? CircleCheck : state === "locked" ? Lock : Play;

  return (
    <li>
      {/* A locked one is still a link: its page says why. */}
      <Link
        href={href}
        aria-current={isActive ? "page" : undefined}
        onClick={onPick}
        className={cn(
          "hover:bg-default flex items-center gap-2 rounded-lg p-2 text-sm",
          state === "locked" && "text-muted",
          isActive && "bg-accent-soft font-semibold",
        )}
      >
        <Icon
          aria-hidden
          className={cn(
            "size-4 shrink-0",
            state === "done" && "text-success",
            state !== "done" && state !== "locked" && "text-accent",
          )}
        />
        <span className="min-w-0 wrap-anywhere">{title}</span>
        {(state === "done" || state === "locked") && (
          <span className="sr-only">{t(state)}</span>
        )}
      </Link>
    </li>
  );
}
