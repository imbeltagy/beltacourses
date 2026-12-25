"use client";

import { useTranslations } from "next-intl";
import { MarkdownView } from "@repo/frontend/components/markdown-view";
import { VideoPlayer } from "@repo/frontend/components/video-player";
import { useGetIntroVideo } from "../../api/hooks/courses/get-intro-video-hook";
import type { CourseDetails } from "../../types/api/courses";
import { DetailsCard } from "../details-card";

/** The introduction and the intro video, each only when the course has it. */
export function CourseIntroduction({ course }: { course: CourseDetails }) {
  const t = useTranslations("courses.details");
  const { mutateAsync: getIntroVideo } = useGetIntroVideo(course.id);

  return (
    <>
      {course.introduction && (
        <DetailsCard title={t("introduction")}>
          <MarkdownView>{course.introduction}</MarkdownView>
        </DetailsCard>
      )}
      {course.intro_video_id &&
        course.permissions.includes("courses:read_content") && (
          <DetailsCard title={t("introVideo")}>
            <VideoPlayer
              key={course.intro_video_id}
              getSource={getIntroVideo}
              title={t("introVideo")}
              poster={course.thumbnail.url}
              className="rounded-xl"
            />
          </DetailsCard>
        )}
    </>
  );
}
