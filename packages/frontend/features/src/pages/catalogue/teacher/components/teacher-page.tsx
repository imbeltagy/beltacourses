"use client";

import { useTranslations } from "next-intl";
import { CourseResults } from "../../../../components/catalogue-lists";
import { WIDE_COURSE_GRID } from "../../../../components/course-card";
import { UserAvatar } from "../../../../components/user-avatar";
import type { CatalogueTeacher } from "../../../../types/api/catalogue";

export function TeacherPage({ teacher }: { teacher: CatalogueTeacher }) {
  const t = useTranslations("catalogue");

  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <UserAvatar user={teacher} className="size-20" />
        <div className="min-w-0">
          <p className="text-accent text-sm font-medium">{t("teacher")}</p>
          <h1 className="text-3xl font-bold wrap-anywhere">{teacher.name}</h1>
        </div>
      </div>
      {teacher.bio && (
        <p className="text-muted mt-3 max-w-2xl wrap-anywhere">{teacher.bio}</p>
      )}
      <div className="mt-8 mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{t("courses")}</h2>
        <p className="text-muted text-sm">
          {t("publishedCount", { count: teacher.courses_count })}
        </p>
      </div>
      <CourseResults
        query={{ author_id: teacher.id }}
        className={WIDE_COURSE_GRID}
      />
    </>
  );
}
