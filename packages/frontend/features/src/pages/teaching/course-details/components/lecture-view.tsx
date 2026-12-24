"use client";

import { useTranslations } from "next-intl";
import { StatusBadge } from "@repo/frontend/ui";
import { MarkdownView } from "@repo/frontend/components/markdown-view";
import { VideoPlayer } from "@repo/frontend/components/video-player";
import { useGetLectureVideo } from "../../../../api/hooks/courses/get-lecture-video-hook";
import type { Lecture } from "../../../../types/api/courses";

/** For someone who may watch the course but not change it. */
export function LectureView({ lecture }: { lecture: Lecture }) {
  const t = useTranslations("courses.lecture");
  const { mutateAsync: getVideo } = useGetLectureVideo(lecture.id);

  return (
    <article className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold wrap-anywhere">{lecture.title}</h2>
        {lecture.is_demo && (
          <StatusBadge variant="secondary">{t("freeDemo")}</StatusBadge>
        )}
      </div>
      {lecture.description && (
        <p className="text-muted wrap-anywhere">{lecture.description}</p>
      )}
      {lecture.video_id && (
        <VideoPlayer
          key={lecture.video_id}
          getSource={getVideo}
          title={lecture.title}
        />
      )}
      <MarkdownView>{lecture.content}</MarkdownView>
    </article>
  );
}
