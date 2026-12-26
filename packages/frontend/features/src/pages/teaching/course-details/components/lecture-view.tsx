"use client";

import { useTranslations } from "next-intl";
import { StatusBadge } from "@repo/frontend/ui";
import { LectureContent } from "../../../../components/lecture-content";
import type { Lecture } from "../../../../types/api/courses";

/** For someone who may watch the course but not change it. */
export function LectureView({ lecture }: { lecture: Lecture }) {
  const t = useTranslations("courses.lecture");

  return (
    <article className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold wrap-anywhere">{lecture.title}</h2>
        {lecture.is_demo && (
          <StatusBadge variant="soft-warning">{t("freeDemo")}</StatusBadge>
        )}
      </div>
      <LectureContent lecture={lecture} />
    </article>
  );
}
