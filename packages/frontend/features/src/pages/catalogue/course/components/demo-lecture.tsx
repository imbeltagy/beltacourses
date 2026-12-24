"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { MarkdownView } from "@repo/frontend/components/markdown-view";
import { VideoPlayer } from "@repo/frontend/components/video-player";
import { useGetDemoLecture } from "../../../../api/hooks/catalogue/get-demo-lecture-hook";
import { useGetDemoVideo } from "../../../../api/hooks/catalogue/get-demo-video-hook";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";

export function DemoLecture({ lectureId }: { lectureId: string }) {
  const tErrors = useTranslations("errors");
  const { data, error } = useGetDemoLecture(lectureId);
  const { mutateAsync: getVideo } = useGetDemoVideo(lectureId);
  const code = errorCode(error);

  if (code) {
    return <ErrorAlert message={localizeError(tErrors, code, "getLecture")} />;
  }
  if (!data) return <Skeleton className="h-32 w-full" />;

  return (
    <div className="flex flex-col gap-3 pb-3">
      {data.video_id && (
        <VideoPlayer
          getSource={getVideo}
          title={data.title}
          className="rounded-xl"
        />
      )}
      <MarkdownView>{data.content}</MarkdownView>
    </div>
  );
}
