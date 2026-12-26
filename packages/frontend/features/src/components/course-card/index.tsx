"use client";

import { useTranslations } from "next-intl";
import { useByline } from "../../hooks/use-byline";
import { usePriceLabel } from "../../hooks/use-price-label";
import { SaveButton } from "../save-button";
import { CourseCardFrame } from "./course-card-frame";
import type { CatalogueCourse } from "../../types/api/catalogue";

export const COURSE_GRID =
  "grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

export function CourseCard({ course }: { course: CatalogueCourse }) {
  const t = useTranslations("catalogue");
  const priceLabel = usePriceLabel();
  const byline = useByline();

  return (
    <CourseCardFrame
      course={course}
      href={`/courses/${course.id}`}
      subtitle={byline(course)}
    >
      <p className="text-muted text-xs">
        {t("cardFacts", {
          count: course.lecture_count,
          demo: String(course.has_free_demo),
        })}
      </p>
      <div className="mt-auto flex items-center justify-between gap-2 pt-2">
        <span className="font-heading text-xl font-bold">
          {priceLabel(course.price_cents)}
        </span>
        <SaveButton course={course} iconOnly />
      </div>
    </CourseCardFrame>
  );
}
