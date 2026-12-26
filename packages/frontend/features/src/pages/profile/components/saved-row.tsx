"use client";

import { useTranslations } from "next-intl";
import { Heart } from "lucide-react";
import { useListSavedRow } from "../../../api/hooks/learning/list-saved-row-hook";
import { useByline } from "../../../hooks/use-byline";
import { usePriceLabel } from "../../../hooks/use-price-label";
import { CourseCardFrame } from "../../../components/course-card/course-card-frame";
import { CourseRow } from "./course-row";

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
        <CourseCardFrame
          course={course}
          href={`/courses/${course.id}`}
          subtitle={byline(course)}
        >
          <div className="mt-auto pt-2 text-sm">
            <span className="font-heading text-xl font-bold">
              {priceLabel(course.price_cents)}
            </span>
          </div>
        </CourseCardFrame>
      )}
      empty={{
        icon: Heart,
        title: t("savedEmptyTitle"),
        body: t("savedEmptyBody"),
      }}
    />
  );
}
