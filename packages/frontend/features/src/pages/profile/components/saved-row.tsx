"use client";

import { useTranslations } from "next-intl";
import { Heart } from "lucide-react";
import { useListSavedRow } from "../../../api/hooks/learning/list-saved-row-hook";
import { useByline } from "../../../hooks/use-byline";
import { usePriceLabel } from "../../../hooks/use-price-label";
import { CourseRow } from "./course-row";
import { RowCard } from "./row-card";

export function SavedRow() {
  const t = useTranslations("profile.courses");
  const byline = useByline();
  const priceLabel = usePriceLabel();
  const list = useListSavedRow();

  return (
    <CourseRow
      title={t("saved")}
      href="/my-courses?tab=saved"
      list={list}
      renderCard={(course) => (
        <RowCard
          course={course}
          href={`/courses/${course.id}`}
          subtitle={byline(course)}
        >
          <span className="font-semibold">
            {priceLabel(course.price_cents)}
          </span>
        </RowCard>
      )}
      empty={{
        icon: Heart,
        title: t("savedEmptyTitle"),
        body: t("savedEmptyBody"),
      }}
    />
  );
}
