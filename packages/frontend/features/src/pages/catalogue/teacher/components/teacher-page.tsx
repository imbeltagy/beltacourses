"use client";

import { useTranslations } from "next-intl";
import { StatusBadge } from "@repo/frontend/ui";
import { CourseResults } from "../../../../components/catalogue-lists";
import { PageWrapper } from "../../../../components/page-wrapper";
import { UserAvatar } from "../../../../components/user-avatar";
import type { CatalogueTeacher } from "../../../../types/api/catalogue";

export function TeacherPage({ teacher }: { teacher: CatalogueTeacher }) {
  const t = useTranslations("catalogue");

  return (
    <PageWrapper
      align="center"
      title={teacher.name}
      badge={<StatusBadge>{t("teacher")}</StatusBadge>}
      description={teacher.bio ?? undefined}
      image={<UserAvatar user={teacher} className="size-24" />}
    >
      <div className="mb-6 flex items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">{t("courses")}</h2>
        <p className="text-muted text-sm">
          {t("publishedCount", { count: teacher.courses_count })}
        </p>
      </div>
      <CourseResults query={{ author_id: teacher.id }} />
    </PageWrapper>
  );
}
