"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { FileText, Video } from "lucide-react";
import { Button, StatusBadge } from "@repo/frontend/ui";
import { TableEmpty } from "../../../../components/table-empty";
import type {
  CourseDetails,
  OutlineLecture,
} from "../../../../types/api/courses";
import { LectureDrawer } from "./lecture-drawer";

type OpenLecture = { id: string; title: string; place: string };

export function ContentTab({ course }: { course: CourseDetails }) {
  const t = useTranslations("admin.courses");
  const tOutline = useTranslations("courses.curriculum");
  const [open, setOpen] = useState<OpenLecture>();
  const canRead = course.permissions.includes("courses:read_content");

  if (course.modules.length === 0)
    return <TableEmpty message={t("noContent")} />;

  return (
    <div className="flex flex-col gap-4">
      {course.modules.map((module, moduleIndex) => (
        <section
          key={module.id}
          className="bg-card overflow-hidden rounded-2xl border text-sm"
        >
          <div className="bg-surface-secondary px-4 py-3">
            <h2 className="font-semibold wrap-anywhere">
              {tOutline("moduleNumber", {
                number: moduleIndex + 1,
                title: module.title,
              })}
            </h2>
            {module.description && (
              <p className="text-muted text-xs wrap-anywhere">
                <bdi>{module.description}</bdi>
              </p>
            )}
          </div>
          <ul>
            {module.lectures.map((lecture, lectureIndex) => (
              <LectureRow
                key={lecture.id}
                lecture={lecture}
                onView={
                  canRead
                    ? () =>
                        setOpen({
                          id: lecture.id,
                          title: lecture.title,
                          place: t("lecturePlace", {
                            module: moduleIndex + 1,
                            lecture: lectureIndex + 1,
                          }),
                        })
                    : undefined
                }
              />
            ))}
          </ul>
        </section>
      ))}
      {open && (
        <LectureDrawer
          key={open.id}
          {...open}
          onClose={() => setOpen(undefined)}
        />
      )}
    </div>
  );
}

function LectureRow({
  lecture,
  onView,
}: {
  lecture: OutlineLecture;
  /** Left out without the permission to read the content. */
  onView: (() => void) | undefined;
}) {
  const t = useTranslations("admin.courses");
  const tLecture = useTranslations("courses.lecture");
  const Icon = lecture.has_video ? Video : FileText;

  return (
    <li className="flex min-h-12 items-center gap-3 border-t px-4 py-2">
      <Icon aria-hidden className="text-accent size-4 shrink-0" />
      <span className="min-w-0 flex-1 wrap-anywhere">{lecture.title}</span>
      {lecture.is_demo && <StatusBadge>{tLecture("freeDemo")}</StatusBadge>}
      <span className="text-muted text-xs">
        {lecture.has_video ? t("hasVideo") : t("textOnly")}
      </span>
      {onView && (
        <Button
          size="sm"
          variant="ghost"
          aria-label={t("viewNamed", { title: lecture.title })}
          onPress={onView}
        >
          {t("viewLecture")}
        </Button>
      )}
    </li>
  );
}
