"use client";

import { MarkdownView } from "@repo/frontend/components/markdown-view";
import { VideoPlayer } from "@repo/frontend/components/video-player";
import { useGetLectureVideo } from "../../api/hooks/courses/get-lecture-video-hook";
import type { Lecture } from "../../types/api/courses";

/** What a lecture teaches, below its title. */
export function LectureContent({ lecture }: { lecture: Lecture }) {
  const { mutateAsync: getVideo } = useGetLectureVideo(lecture.id);

  return (
    <>
      {lecture.description && (
        <p className="text-muted wrap-anywhere">
          <bdi>{lecture.description}</bdi>
        </p>
      )}
      {lecture.video_id && (
        <VideoPlayer
          key={lecture.video_id}
          getSource={getVideo}
          title={lecture.title}
        />
      )}
      <MarkdownView>{lecture.content}</MarkdownView>
    </>
  );
}
