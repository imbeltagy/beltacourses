"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Clock, Play, Video } from "lucide-react";
import { VideoPlayer } from "@repo/frontend/components/video-player";
import { useGetPublicIntroVideo } from "../../../../api/hooks/catalogue/get-public-intro-video-hook";
import { SaveButton } from "../../../../components/save-button";
import { usePriceLabel } from "../../../../hooks/use-price-label";
import type { CatalogueCourseDetails } from "../../../../types/api/catalogue";
import type { CourseViewer } from "../../../../types/api/learning";
import { BuyPanel } from "./buy-panel";
import { ManageCourse } from "./manage-course";

/** The poster or intro video, the price and what the course holds. */
export function CourseSummary({
  course,
  viewer,
}: {
  course: CatalogueCourseDetails;
  /** `null` for a guest. */
  viewer: CourseViewer | null;
}) {
  const t = useTranslations("catalogue");
  const priceLabel = usePriceLabel();
  const { mutateAsync: getIntroVideo } = useGetPublicIntroVideo(course.id);
  const lectures = course.modules.flatMap((module) => module.lectures);

  return (
    <aside className="order-first flex flex-col gap-4 rounded-2xl border p-4 lg:order-none">
      {course.has_intro_video ? (
        <VideoPlayer
          getSource={getIntroVideo}
          title={t("introVideo")}
          poster={course.thumbnail.url}
          className="rounded-xl"
        />
      ) : (
        <Image
          unoptimized
          width={384}
          height={216}
          src={course.thumbnail.url}
          alt=""
          className="aspect-video w-full rounded-xl object-cover"
        />
      )}
      <p className="text-3xl font-bold">{priceLabel(course.price_cents)}</p>
      {viewer?.can_watch ? (
        <ManageCourse courseId={course.id} />
      ) : (
        <BuyPanel
          course={course}
          wasRefunded={viewer?.purchase?.status === "refunded"}
        />
      )}
      <SaveButton course={course} />
      <ul className="text-muted border-separator flex flex-col gap-2 border-t pt-4 text-sm">
        <li className="flex items-center gap-2">
          <Video aria-hidden className="size-4 shrink-0" />
          {t("lectureFacts", {
            lectures: lectures.length,
            videos: lectures.filter((lecture) => lecture.has_video).length,
          })}
        </li>
        {lectures.some((lecture) => lecture.is_demo) && (
          <li className="flex items-center gap-2">
            <Play aria-hidden className="size-4 shrink-0 rtl:-scale-x-100" />
            {t("hasDemo")}
          </li>
        )}
        <li className="flex items-center gap-2">
          <Clock aria-hidden className="size-4 shrink-0" />
          {t("keptAfterClose")}
        </li>
      </ul>
    </aside>
  );
}
