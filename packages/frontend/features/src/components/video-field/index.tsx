"use client";

import { useId } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { RotateCcw, TriangleAlert, Video } from "lucide-react";
import { Button, ProgressBar } from "@repo/frontend/ui";
import { cn } from "@repo/frontend/utils";
import { VIDEO_TYPES } from "../../configs/courses";
import { formatFileSize } from "../../utils/file-size";
import { FileDrop } from "../file-drop";
import { FileButton } from "../file-drop/file-button";
import type { VideoValue } from "./types";
import { useVideoUpload } from "./use-video-upload";
import { VideoPreview } from "./video-preview";

export function VideoField({
  label,
  hint,
  poster,
  value,
  onChange,
  onUploadingChange,
  getSavedSource,
}: {
  label: string;
  hint: string;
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
  const { upload, refusal, start, cancel } = useVideoUpload(
    onChange,
    onUploadingChange,
  );

  function renderContent() {
    if (upload?.error) {
      return (
        <div
          role="alert"
          className="border-danger flex flex-wrap items-center gap-3 rounded-2xl border p-4 text-sm"
        >
          <TriangleAlert aria-hidden className="text-danger size-5" />
          <div className="min-w-0 flex-1">
            <p className="font-medium wrap-anywhere">
              {t("notUploaded", { name: upload.file.name })}
            </p>
            <p className="text-muted text-xs">{upload.error}</p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onPress={() => void start(upload.file)}
          >
            <RotateCcw aria-hidden />
            {t("tryAgain")}
          </Button>
          <Button size="sm" variant="ghost" onPress={cancel}>
            {t("remove")}
          </Button>
        </div>
      );
    }

    if (upload) {
      const percent = Math.floor((upload.loaded / upload.total) * 100);

      return (
        <div className="flex flex-col gap-2 rounded-2xl border p-4 text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <Video aria-hidden className="text-accent size-5" />
            <div className="min-w-0 flex-1">
              <p className="font-medium wrap-anywhere">{upload.file.name}</p>
              <p className="text-muted text-xs">
                {t("progress", {
                  loaded: formatFileSize(format, upload.loaded),
                  total: formatFileSize(format, upload.total),
                  percent: format.number(percent / 100, { style: "percent" }),
                })}
              </p>
            </div>
            <Button size="sm" variant="ghost" onPress={cancel}>
              {t("cancelUpload")}
            </Button>
          </div>
          <ProgressBar aria-labelledby={labelId} value={percent} size="sm">
            <ProgressBar.Track>
              <ProgressBar.Fill />
            </ProgressBar.Track>
          </ProgressBar>
          <p className="text-muted text-xs">{t("keepWriting")}</p>
        </div>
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
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-1">
      <span
        id={labelId}
        className={cn("text-sm font-medium", refusal && "text-danger")}
      >
        {label}
      </span>
      {renderContent()}
      {refusal && (
        <p role="alert" className="text-danger ps-2 text-xs">
          {refusal}
        </p>
      )}
    </div>
  );
}
