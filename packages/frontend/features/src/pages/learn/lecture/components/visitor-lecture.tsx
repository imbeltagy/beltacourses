"use client";

import { useTranslations } from "next-intl";
import { Lock, Play } from "lucide-react";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { useIsSignedIn } from "../../../../components/session";
import { usePriceLabel } from "../../../../hooks/use-price-label";
import { NARROW_PAGE_WIDTH } from "../../../../configs/page-width";
import type { LearnCourse } from "../../../../types/api/learn-course";
import {
  lecturePath,
  type PlacedLecture,
} from "../../../../utils/course-lectures";
import { withQuery } from "../../../../utils/with-query";
import { LectureBody } from "./lecture-body";

/** Someone without the course: a demo plays, anything else says how to get it. */
export function VisitorLecture({
  course,
  lecture,
  wasRefunded,
}: {
  course: LearnCourse;
  lecture: PlacedLecture;
  wasRefunded: boolean;
}) {
  const t = useTranslations("learning");
  const priceLabel = usePriceLabel();
  const href = `/courses/${course.id}`;
  const price = "price_cents" in course ? Number(course.price_cents) : null;

  return (
    <>
      {lecture.is_demo && (
        <div className="bg-accent-soft text-accent-soft-foreground">
          <div
            className={`mx-auto flex w-full flex-wrap items-center gap-x-5 gap-y-3 px-4 py-2.5 text-sm sm:px-6 ${NARROW_PAGE_WIDTH}`}
          >
            <Play aria-hidden className="text-accent size-4 rtl:-scale-x-100" />
            <p className="min-w-56 flex-1 wrap-anywhere">
              {t("watchingDemo", { title: course.title })}
            </p>
            <Link href={href} className="hover:text-accent font-medium">
              {t("viewCourse")}
            </Link>
            {price !== null && (
              <Link
                href={href}
                className={buttonVariants({
                  size: "sm",
                  className: "button--highlight",
                })}
              >
                {price === 0
                  ? t("get")
                  : t("buyFor", { price: priceLabel(price) })}
              </Link>
            )}
          </div>
        </div>
      )}
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 pt-8 pb-16 sm:px-6">
        {lecture.is_demo ? (
          <LectureBody lectureId={lecture.id} poster={course.thumbnail.url}>
            <h1 className="text-2xl font-bold md:text-4xl wrap-anywhere">
              {lecture.title}
            </h1>
          </LectureBody>
        ) : (
          <NoAccess
            courseId={course.id}
            lectureId={lecture.id}
            wasRefunded={wasRefunded}
          />
        )}
      </main>
    </>
  );
}

function NoAccess({
  courseId,
  lectureId,
  wasRefunded,
}: {
  courseId: string;
  lectureId: string;
  wasRefunded: boolean;
}) {
  const t = useTranslations("learning");
  const isSignedIn = useIsSignedIn();

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border px-4 py-12 text-center">
      <Lock aria-hidden className="text-muted size-7" />
      <h1 className="text-lg font-semibold">
        {wasRefunded ? t("refundedTitle") : t("noAccessTitle")}
      </h1>
      <p className="text-muted text-sm">
        {wasRefunded ? t("refundedNote") : t("noAccessBody")}
      </p>
      {!isSignedIn && (
        <Link
          href={withQuery("/login", {
            redirect_to: lecturePath(courseId, lectureId),
          })}
          className={buttonVariants({ variant: "outline" })}
        >
          {t("logIn")}
        </Link>
      )}
      <Link href={`/courses/${courseId}`} className={buttonVariants()}>
        {t("viewCourse")}
      </Link>
    </div>
  );
}
