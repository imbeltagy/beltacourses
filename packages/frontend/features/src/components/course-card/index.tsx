"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { buttonVariants, Card } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { useByline } from "../../hooks/use-byline";
import { usePriceLabel } from "../../hooks/use-price-label";
import { SaveButton } from "../save-button";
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
    <Card className="h-full gap-0 overflow-hidden rounded-2xl border p-0 shadow-none">
      <Image
        unoptimized
        width={384}
        height={216}
        src={course.thumbnail.url}
        alt=""
        className="aspect-video w-full object-cover"
      />
      <div className="flex flex-1 flex-col gap-1 p-4">
        <h3 className="font-semibold wrap-anywhere">
          <Link href={href} className="hover:text-accent">
            {course.title}
          </Link>
        </h3>
        <p className="text-muted text-xs wrap-anywhere">{byline(course)}</p>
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
      </div>
    </Card>
  );
}
