"use client";

import { useTranslations } from "next-intl";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { useByline } from "../../hooks/use-byline";
import { usePriceLabel } from "../../hooks/use-price-label";
import { SaveButton } from "../save-button";
import { CourseCardFrame } from "./course-card-frame";
import type { CatalogueCourse } from "../../types/api/catalogue";

export const COURSE_GRID = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";
/** For a page without a filter column beside the cards. */
export const WIDE_COURSE_GRID = `${COURSE_GRID} xl:grid-cols-4`;

export function CourseCard({ course }: { course: CatalogueCourse }) {
  const t = useTranslations("catalogue");
  const priceLabel = usePriceLabel();
  const byline = useByline();
  const href = `/courses/${course.id}`;

  return (
    <CourseCardFrame course={course} href={href} subtitle={byline(course)}>
      <p className="text-muted line-clamp-2 text-sm wrap-anywhere">
        {course.description}
      </p>
      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        <span className="font-bold">{priceLabel(course.price_cents)}</span>
        <div className="flex items-center gap-2">
          <SaveButton course={course} iconOnly />
          <Link
            href={href}
            aria-label={t("viewNamed", { title: course.title })}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {t("view")}
          </Link>
        </div>
      </div>
    </CourseCardFrame>
  );
}
