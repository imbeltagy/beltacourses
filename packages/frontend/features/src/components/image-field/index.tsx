"use client";

import { useId } from "react";
import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { Image as ImageIcon, TriangleAlert } from "lucide-react";
import { Button, Spinner } from "@repo/frontend/ui";
import { cn } from "@repo/frontend/utils";
import { IMAGE_TYPES } from "../../configs/courses";
import { formatFileSize } from "../../utils/file-size";
import { FileDrop } from "../file-drop";
import { FileButton } from "../file-drop/file-button";
import type { ImageValue } from "./types";
import { useImageUpload } from "./use-image-upload";

export function ImageField({
  label,
  value,
  onChange,
  onUploadingChange,
  errorMessage,
}: {
  label: string;
  value: ImageValue | null;
  onChange: (value: ImageValue | null) => void;
  onUploadingChange: (isUploading: boolean) => void;
  errorMessage?: string;
}) {
  const t = useTranslations("courses.upload");
  const format = useFormatter();
  const labelId = useId();
  const { pending, refusal, upload, discard } = useImageUpload(
    onChange,
    onUploadingChange,
  );
  const message = refusal ?? errorMessage;

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-1">
      <span
        id={labelId}
        className={cn("text-sm font-medium", message && "text-danger")}
      >
        {label}
      </span>

      {pending || value ? (
        <div
          className={cn(
            "flex flex-wrap items-center gap-4 rounded-2xl border p-3 text-sm",
            (pending?.error || message) && "border-danger",
          )}
        >
          {pending ? (
            <div className="bg-default flex aspect-video w-44 items-center justify-center rounded-xl">
              {pending.error ? (
                <TriangleAlert aria-hidden className="text-danger size-6" />
              ) : (
                <Spinner aria-label={t("uploading")} />
              )}
            </div>
          ) : value ? (
            <Image
              unoptimized
              width={176}
              height={99}
              src={value.url}
              alt=""
              className="aspect-video w-44 rounded-xl object-cover"
            />
          ) : null}
          <div className="min-w-0 flex-1" aria-live="polite">
            <p className="font-medium wrap-anywhere">
              {pending ? pending.file.name : (value?.name ?? t("currentImage"))}
            </p>
            <p
              className={cn(
                "text-xs",
                pending?.error ? "text-danger" : "text-muted",
              )}
            >
              {pending
                ? (pending.error ?? t("uploading"))
                : value?.size !== undefined &&
                  t("uploaded", {
                    size: formatFileSize(format, value.size),
                  })}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {pending?.error && (
                <Button size="sm" onPress={() => void upload(pending.file)}>
                  {t("tryAgain")}
                </Button>
              )}
              <FileButton accept={IMAGE_TYPES} onFile={upload}>
                {t("replace")}
              </FileButton>
              <Button
                size="sm"
                variant="ghost"
                onPress={() => {
                  discard();
                  // A failed or running replacement is dropped first; the saved image stays.
                  if (!pending) onChange(null);
                }}
              >
                {t("remove")}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <FileDrop accept={IMAGE_TYPES} onFile={upload} isInvalid={!!message}>
          <ImageIcon
            aria-hidden
            className={cn("size-6", message ? "text-danger" : "text-muted")}
          />
          <span className="font-medium">{t("dropImage")}</span>
          <span className="text-muted text-xs">{t("imageHint")}</span>
        </FileDrop>
      )}
      {message && <p className="text-danger ps-2 text-xs">{message}</p>}
    </div>
  );
}
