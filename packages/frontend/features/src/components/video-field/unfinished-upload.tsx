"use client";

import { useFormatter, useTranslations } from "next-intl";
import { CircleAlert, FileClock } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { VIDEO_TYPES } from "../../configs/courses";
import { formatFileSize } from "../../utils/file-size";
import { FileButton } from "../file-drop/file-button";
import type { useVideoUpload } from "./use-video-upload";

type Props = Pick<ReturnType<typeof useVideoUpload>, "needsFile"> & {
  unfinished: NonNullable<ReturnType<typeof useVideoUpload>["unfinished"]>;
  onContinue: () => void;
  onDiscard: () => void;
  onFile: (file: File) => void;
};

/** An upload of this form that was going on when the page was closed. */
export function UnfinishedUpload({
  unfinished: { upload, loaded, isElsewhere, isExpired, isFinished },
  needsFile,
  onContinue,
  onDiscard,
  onFile,
}: Props) {
  const t = useTranslations("courses.upload.unfinished");
  const format = useFormatter();
  const Icon = isExpired ? CircleAlert : FileClock;

  function renderDetails() {
    if (isElsewhere) return t("elsewhere");
    if (isExpired) return t("expired");
    if (isFinished) return t("finished");
    if (needsFile) {
      return t("pickAgain", {
        name: upload.name,
        size: formatFileSize(format, upload.size),
        date: format.dateTime(upload.last_modified, {
          dateStyle: "medium",
          timeStyle: "short",
        }),
      });
    }
    return t("progress", {
      loaded: formatFileSize(format, loaded),
      total: formatFileSize(format, upload.size),
    });
  }

  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-3 rounded-2xl border p-4 text-sm"
    >
      <Icon aria-hidden className="text-accent size-5 shrink-0" />
      <div className="min-w-48 flex-1">
        <p className="font-medium wrap-anywhere">
          {t(isElsewhere ? "titleElsewhere" : "title", { name: upload.name })}
        </p>
        <p className="text-muted text-xs wrap-anywhere">{renderDetails()}</p>
      </div>
      {!isElsewhere && (
        <div className="flex flex-wrap gap-2">
          {!isExpired &&
            (needsFile ? (
              <FileButton accept={VIDEO_TYPES} onFile={onFile}>
                {t("chooseFile")}
              </FileButton>
            ) : (
              <Button size="sm" variant="outline" onPress={onContinue}>
                {t("continue")}
              </Button>
            ))}
          <Button size="sm" variant="ghost" onPress={onDiscard}>
            {isExpired ? t("dismiss") : t("discard")}
          </Button>
        </div>
      )}
    </div>
  );
}
