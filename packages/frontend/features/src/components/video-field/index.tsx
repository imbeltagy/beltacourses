"use client";

import { useId, useRef } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Video } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { cn } from "@repo/frontend/utils";
import { VIDEO_TYPES } from "../../configs/courses";
import { formatFileSize } from "../../utils/file-size";
import { FileDrop } from "../file-drop";
import { FileButton } from "../file-drop/file-button";
import type { VideoValue } from "./types";
import { UnfinishedUpload } from "./unfinished-upload";
import { UploadPanel } from "./upload-panel";
import { useVideoUpload } from "./use-video-upload";
import { VideoPreview } from "./video-preview";

export function VideoField({
  label,
  hint,
  form,
  poster,
  value,
  onChange,
  onUploadingChange,
  getSavedSource,
}: {
  label: string;
  hint: string;
  /** Tells the forms apart: an unfinished upload is offered in the same one again. */
  form: string;
  /** Image shown until the video plays. */
  poster?: string;
  value: VideoValue | null;
  onChange: (value: VideoValue | null) => void;
  onUploadingChange: (isUploading: boolean) => void;
  /** The link of the saved video. */
  getSavedSource?: () => Promise<{ url: string }>;
}) {
  const t = useTranslations("courses.upload");
  const format = useFormatter();
  const labelId = useId();
  const groupRef = useRef<HTMLDivElement>(null);
  const video = useVideoUpload({
    form,
    onUploaded: onChange,
    onUploadingChange,
  });
  const { refusal, start } = video;

  /** The button that was pressed is gone by then. */
  const thenFocusGroup = (act: () => void) => () => {
    act();
    groupRef.current?.focus();
  };

  function renderContent() {
    if (video.active) {
      return (
        <UploadPanel
          upload={video.active}
          labelId={labelId}
          onPause={video.pause}
          onResume={video.resume}
          onRetry={thenFocusGroup(video.retry)}
          onCancel={thenFocusGroup(video.cancel)}
        />
      );
    }

    if (value) {
      return (
        <div className="flex flex-wrap items-center gap-4 rounded-2xl border p-3 text-sm">
          <div className="w-full sm:w-64">
            <VideoPreview
              key={value.id}
              video={value}
              title={value.name ?? label}
              poster={poster}
              getSavedSource={getSavedSource}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-medium wrap-anywhere">
              {value.name ?? t("currentVideo")}
            </p>
            {value.size !== undefined && (
              <p className="text-muted text-xs">
                {t("uploaded", { size: formatFileSize(format, value.size) })}
              </p>
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              <FileButton accept={VIDEO_TYPES} onFile={start}>
                {t("replace")}
              </FileButton>
              <Button size="sm" variant="ghost" onPress={() => onChange(null)}>
                {t("remove")}
              </Button>
            </div>
          </div>
        </div>
      );
    }

    // A new file would replace the unfinished one: that is discarded first.
    if (video.canContinue) return null;

    return (
      <FileDrop accept={VIDEO_TYPES} onFile={start} isInvalid={!!refusal}>
        <Video
          aria-hidden
          className={cn("size-6", refusal ? "text-danger" : "text-muted")}
        />
        <span className="font-medium">{t("dropVideo")}</span>
        <span className="text-muted text-xs">{hint}</span>
      </FileDrop>
    );
  }

  return (
    <div
      ref={groupRef}
      role="group"
      tabIndex={-1}
      aria-labelledby={labelId}
      className="flex flex-col gap-1 outline-none"
    >
      <span
        id={labelId}
        className={cn("text-sm font-medium", refusal && "text-danger")}
      >
        {label}
      </span>
      {video.unfinished && (
        <UnfinishedUpload
          unfinished={video.unfinished}
          needsFile={video.needsFile}
          onContinue={thenFocusGroup(video.resumeUnfinished)}
          onDiscard={thenFocusGroup(() => void video.discardUnfinished())}
          onFile={video.pickAgain}
        />
      )}
      {renderContent()}
      {refusal && (
        <p role="alert" className="text-danger ps-2 text-xs">
          {refusal}
        </p>
      )}
    </div>
  );
}
