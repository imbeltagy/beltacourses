"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { MarkdownView } from "@repo/frontend/components/markdown-view";
import { VideoPlayer } from "@repo/frontend/components/video-player";
import { useGetDemoLecture } from "../../../../api/hooks/catalogue/get-demo-lecture-hook";
import { useGetDemoVideo } from "../../../../api/hooks/catalogue/get-demo-video-hook";
import { useGetLecture } from "../../../../api/hooks/courses/get-lecture-hook";
import { useGetLectureVideo } from "../../../../api/hooks/courses/get-lecture-video-hook";
import { queryKeys } from "../../../../api/query-keys";
import { useIsSignedIn } from "../../../../components/session";
import type { Lecture, Playback } from "../../../../types/api/courses";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";

type Props = {
  lectureId: string;
  /** Image URL shown until the video plays. */
  poster: string;
  onEnded?: () => void;
  children: React.ReactNode;
};

/** The video, the children (title and place) and the text of a lecture. */
export function LectureBody(props: Props) {
  return useIsSignedIn() ? <Mine {...props} /> : <Public {...props} />;
}

function Mine(props: Props) {
  const queryClient = useQueryClient();
  const query = useGetLecture(props.lectureId);
  const { mutateAsync: getVideo } = useGetLectureVideo(props.lectureId);
  const code = errorCode(query.error);

  // Refused: the access changed since the page was drawn.
  useEffect(() => {
    if (code !== "FORBIDDEN") return;
    void queryClient.invalidateQueries({ queryKey: queryKeys.learning.all });
  }, [code, queryClient]);

  return <Shown {...props} query={query} getVideo={getVideo} />;
}

function Public(props: Props) {
  const query = useGetDemoLecture(props.lectureId);
  const { mutateAsync: getVideo } = useGetDemoVideo(props.lectureId);

  return <Shown {...props} query={query} getVideo={getVideo} />;
}

function Shown({
  query: { data, error },
  getVideo,
  poster,
  onEnded,
  children,
}: Props & {
  query: { data: Lecture | undefined; error: Error | null };
  getVideo: () => Promise<Playback>;
}) {
  const tErrors = useTranslations("errors");
  const code = errorCode(error);

  if (code) {
    return (
      <>
        {children}
        <ErrorAlert message={localizeError(tErrors, code, "getLecture")} />
      </>
    );
  }

  return (
    <>
      {!data ? (
        <Skeleton className="aspect-video w-full rounded-2xl" />
      ) : (
        data.video_id && (
          <VideoPlayer
            getSource={getVideo}
            title={data.title}
            poster={poster}
            className="rounded-2xl"
            onEnded={onEnded}
          />
        )
      )}
      {children}
      {data && <MarkdownView>{data.content}</MarkdownView>}
    </>
  );
}
