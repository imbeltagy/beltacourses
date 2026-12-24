"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ClientErrorCode } from "@repo/frontend/utils/api-client";
import { useUploadVideo } from "../../api/hooks/storage/upload-video-hook";
import { VIDEO_MAX_BYTES, VIDEO_TYPES } from "../../configs/courses";
import { localizeError } from "../../utils/localize-error";
import type { VideoValue } from "./types";

type Upload = { file: File; loaded: number; total: number; error?: string };

export function useVideoUpload(
  onUploaded: (video: VideoValue) => void,
  onUploadingChange: (isUploading: boolean) => void,
) {
  const t = useTranslations("courses.upload");
  const tErrors = useTranslations("errors");
  const { mutateAsync } = useUploadVideo();
  const [upload, setUpload] = useState<Upload>();
  const [refusal, setRefusal] = useState<string>();
  const controllerRef = useRef<AbortController>(undefined);
  const isUploading = !!upload && !upload.error;

  useEffect(() => {
    onUploadingChange(isUploading);
    return () => onUploadingChange(false);
  }, [isUploading, onUploadingChange]);

  // Leaving the page or the lecture stops the upload.
  useEffect(() => () => controllerRef.current?.abort(), []);

  async function start(file: File) {
    if (!VIDEO_TYPES.includes(file.type) || file.size > VIDEO_MAX_BYTES) {
      setRefusal(t("videoRules"));
      return;
    }

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setRefusal(undefined);
    setUpload({ file, loaded: 0, total: file.size });

    const result = await mutateAsync({
      file,
      signal: controller.signal,
      onUploadProgress: (loaded, total) => {
        if (controller.signal.aborted) return;
        setUpload({ file, loaded, total });
      },
    });
    if (controller.signal.aborted) return;

    if (!result.success) {
      if (result.error === ClientErrorCode.ABORTED) return;
      setUpload({
        file,
        loaded: 0,
        total: file.size,
        error: localizeError(tErrors, result.error, "uploadFile"),
      });
      return;
    }

    setUpload(undefined);
    onUploaded({ ...result.data, file });
  }

  function cancel() {
    controllerRef.current?.abort();
    setUpload(undefined);
    setRefusal(undefined);
  }

  return { upload, refusal, start, cancel };
}
