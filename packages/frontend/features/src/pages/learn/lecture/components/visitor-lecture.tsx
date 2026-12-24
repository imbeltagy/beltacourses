"use client";

import { useTranslations } from "next-intl";
import { Lock, Play } from "lucide-react";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { useListMyPurchases } from "../../../../api/hooks/purchases/list-my-purchases-hook";
import { useGetCurrentUser } from "../../../../api/hooks/users/get-current-user-hook";
import { useIsSignedIn } from "../../../../components/session";
import { usePriceLabel } from "../../../../hooks/use-price-label";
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
}: {
  course: LearnCourse;
  lecture: PlacedLecture;
}) {
  const t = useTranslations("learning");
  const priceLabel = usePriceLabel();
  const href = `/courses/${course.id}`;
  const price = "price_cents" in course ? Number(course.price_cents) : null;

  return (
    <>
      {lecture.is_demo && (
        <div className="bg-accent-soft flex flex-wrap items-center gap-3 px-4 py-2 text-sm sm:px-6">
          <Play aria-hidden className="text-accent size-4 rtl:-scale-x-100" />
          <p className="min-w-0 flex-1 wrap-anywhere">
            {t("watchingDemo", { title: course.title })}
          </p>
          <Link href={href} className="hover:text-accent font-medium">
            {t("viewCourse")}
          </Link>
          {price !== null && (
            <Link href={href} className={buttonVariants({ size: "sm" })}>
              {price === 0
                ? t("get")
                : t("buyFor", { price: priceLabel(price) })}
            </Link>
          )}
        </div>
      )}
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6">
        {lecture.is_demo ? (
          <LectureBody lectureId={lecture.id}>
            <h1 className="text-2xl font-bold wrap-anywhere">
              {lecture.title}
            </h1>
          </LectureBody>
        ) : (
          <NoAccess courseId={course.id} lectureId={lecture.id} />
        )}
      </main>
    </>
  );
}

function NoAccess({
  courseId,
  lectureId,
}: {
  courseId: string;
  lectureId: string;
}) {
  const t = useTranslations("learning");
  const isSignedIn = useIsSignedIn();
  const { data: user } = useGetCurrentUser({ enabled: isSignedIn });
  const refunded = useListMyPurchases(
    { status: "refunded", limit: 100 },
    { enabled: user?.confirmed === true },
  );
  const wasRefunded = refunded.data?.data.some(
    ({ course_id }) => course_id === courseId,
  );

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
