"use client";

import { useTranslations } from "next-intl";
import { CourseResults } from "../../../../components/catalogue-lists";
import { WIDE_COURSE_GRID } from "../../../../components/course-card";
import { PROFILE_GRID, ProfileCard } from "../../../../components/profile-card";
import { UserAvatar } from "../../../../components/user-avatar";
import type { CatalogueAcademyDetails } from "../../../../types/api/catalogue";

export function AcademyPage({ academy }: { academy: CatalogueAcademyDetails }) {
  const t = useTranslations("catalogue");

  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <UserAvatar
          user={{ name: academy.name, avatar: academy.logo }}
          className="size-20"
        />
        <div className="min-w-0">
          <p className="text-accent text-sm font-medium">{t("academy")}</p>
          <h1 className="text-3xl font-bold wrap-anywhere">{academy.name}</h1>
        </div>
      </div>
      {academy.description && (
        <p className="text-muted mt-3 max-w-2xl wrap-anywhere">
          {academy.description}
        </p>
      )}
      <div className="mt-8 mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{t("courses")}</h2>
        <p className="text-muted text-sm">
          {t("publishedCount", { count: academy.courses_count })}
        </p>
      </div>
      <CourseResults
        query={{ academy_id: academy.id }}
        className={WIDE_COURSE_GRID}
      />
      {academy.teachers.length > 0 && (
        <>
          <h2 className="mt-4 mb-4 text-xl font-semibold">{t("teachers")}</h2>
          <ul className={PROFILE_GRID}>
            {academy.teachers.map(({ id, name, avatar }) => (
              <li key={id}>
                <ProfileCard
                  href={`/teachers/${id}`}
                  name={name}
                  imageUrl={avatar?.url}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
