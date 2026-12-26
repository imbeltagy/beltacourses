"use client";

import { useTranslations } from "next-intl";
import { StatusBadge } from "@repo/frontend/ui";
import { CourseResults } from "../../../../components/catalogue-lists";
import { PageWrapper } from "../../../../components/page-wrapper";
import { ProfileCard } from "../../../../components/profile-card";
import { UserAvatar } from "../../../../components/user-avatar";
import type { CatalogueAcademyDetails } from "../../../../types/api/catalogue";
import { CARD_GRID } from "../../../../configs/card-grid";

export function AcademyPage({ academy }: { academy: CatalogueAcademyDetails }) {
  const t = useTranslations("catalogue");

  return (
    <PageWrapper
      align="center"
      title={academy.name}
      badge={<StatusBadge>{t("academy")}</StatusBadge>}
      description={academy.description ?? undefined}
      image={
        <UserAvatar
          user={{ name: academy.name, avatar: academy.logo }}
          className="size-24"
        />
      }
    >
      <div className="mb-6 flex items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">{t("courses")}</h2>
        <p className="text-muted text-sm">
          {t("publishedCount", { count: academy.courses_count })}
        </p>
      </div>
      <CourseResults query={{ academy_id: academy.id }} />
      {academy.teachers.length > 0 && (
        <>
          <h2 className="my-6 text-2xl font-semibold">{t("teachers")}</h2>
          <ul className={CARD_GRID}>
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
    </PageWrapper>
  );
}
