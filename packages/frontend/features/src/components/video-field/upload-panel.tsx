"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Pause, Play, RotateCcw, TriangleAlert, Video } from "lucide-react";
import { Button, ProgressBar } from "@repo/frontend/ui";
import { ANNOUNCE_EVERY_PERCENT } from "../../configs/uploads";
import { formatFileSize } from "../../utils/file-size";
import { localizeError } from "../../utils/localize-error";
import { useTimeLeft } from "./use-time-left";
import type { ActiveUpload } from "./use-video-upload";

const REFUSED = ["UNSUPPORTED_FILE_TYPE", "UPLOAD_SIZE_MISMATCH"];

/** The upload that is going on in this tab. */
export function UploadPanel({
  upload,
  labelId,
  onPause,
  onResume,
  onRetry,
  onCancel,
}: {
  upload: ActiveUpload;
  labelId: string;
  onPause: () => void;
  onResume: () => void;
  onRetry: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations("courses.upload");
  const tErrors = useTranslations("errors");
  const format = useFormatter();
  const { file, status, loaded, speed, error } = upload;
  const percent = Math.floor((loaded / file.size) * 100);
  const showPercent = (value: number) =>
    format.number(value / 100, { style: "percent" });
  const timeLeft = useTimeLeft(speed && (file.size - loaded) / speed);

  if (status === "failed") {
    return (
      <div
        role="alert"
        className="border-danger flex flex-wrap items-center gap-3 rounded-2xl border p-4 text-sm"
      >
        <TriangleAlert aria-hidden className="text-danger size-5" />
        <div className="min-w-48 flex-1">
          <p className="font-medium wrap-anywhere">
            {t("notUploaded", { name: file.name })}
          </p>
          <p className="text-muted text-xs">
            {localizeError(tErrors, error ?? "", "uploadFile")}
          </p>
        </div>
        {!REFUSED.includes(error ?? "") && (
          <Button size="sm" variant="outline" onPress={onRetry}>
            <RotateCcw aria-hidden />
            {error === "UPLOAD_NOT_FOUND" ? t("startAgain") : t("tryAgain")}
          </Button>
        )}
        <Button size="sm" variant="ghost" onPress={onCancel}>
          {t("remove")}
        </Button>
      </div>
    );
  }

  const announced =
    Math.floor(percent / ANNOUNCE_EVERY_PERCENT) * ANNOUNCE_EVERY_PERCENT;
  const announcement =
    status === "uploading"
      ? t("announce", { percent: showPercent(announced) })
      : t(`status.${status}`);
  const isPaused = status === "paused";

  return (
    <div className="flex flex-col gap-2 rounded-2xl border p-4 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <Video aria-hidden className="text-accent size-5" />
        <div className="min-w-48 flex-1">
          <p className="font-medium wrap-anywhere">{file.name}</p>
          <p className="text-muted text-xs">
            {t("progress", {
              loaded: formatFileSize(format, loaded),
              total: formatFileSize(format, file.size),
              percent: showPercent(percent),
            })}
          </p>
        </div>
        {(isPaused || status === "uploading") && (
          <Button
            size="sm"
            variant="outline"
            onPress={isPaused ? onResume : onPause}
          >
            {isPaused ? (
              <Play aria-hidden className="rtl:-scale-x-100" />
            ) : (
              <Pause aria-hidden />
            )}
            {isPaused ? t("resume") : t("pause")}
          </Button>
        )}
        {status !== "finishing" && (
          <Button size="sm" variant="ghost" onPress={onCancel}>
            {t("cancelUpload")}
          </Button>
        )}
      </div>
      <ProgressBar aria-labelledby={labelId} value={percent} size="sm">
        <ProgressBar.Track>
          <ProgressBar.Fill />
        </ProgressBar.Track>
      </ProgressBar>
      <p className="text-muted text-xs">
        {status === "uploading"
          ? speed && timeLeft
            ? t("speed", { speed: formatFileSize(format, speed), timeLeft })
            : t("keepWriting")
          : t(`status.${status}`)}
      </p>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
