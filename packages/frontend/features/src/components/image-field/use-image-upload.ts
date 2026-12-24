"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useUploadImage } from "../../api/hooks/storage/upload-image-hook";
import { IMAGE_MAX_BYTES, IMAGE_TYPES } from "../../configs/courses";
import { localizeError } from "../../utils/localize-error";
import type { ImageValue } from "./types";

/** Uploads the picked image at once. A newer pick makes an older answer worthless. */
export function useImageUpload(
  onUploaded: (image: ImageValue) => void,
  onUploadingChange: (isUploading: boolean) => void,
) {
  const t = useTranslations("courses.upload");
  const tErrors = useTranslations("errors");
  const { mutateAsync } = useUploadImage();
  const [pending, setPending] = useState<{ file: File; error?: string }>();
  const [refusal, setRefusal] = useState<string>();
  const latestRef = useRef(0);
  const isUploading = !!pending && !pending.error;

  useEffect(() => {
    onUploadingChange(isUploading);
    return () => onUploadingChange(false);
  }, [isUploading, onUploadingChange]);

  async function upload(file: File) {
    if (!IMAGE_TYPES.includes(file.type) || file.size > IMAGE_MAX_BYTES) {
      setRefusal(t("imageRules"));
      return;
    }

    const id = ++latestRef.current;
    setRefusal(undefined);
    setPending({ file });
    const result = await mutateAsync(file);
    if (id !== latestRef.current) return;

    if (!result.success) {
      setPending({
        file,
        error: localizeError(tErrors, result.error, "uploadFile"),
      });
      return;
    }

    setPending(undefined);
    onUploaded({ ...result.data, name: file.name, size: file.size });
  }

  function discard() {
    latestRef.current += 1;
    setPending(undefined);
    setRefusal(undefined);
  }

  return { pending, refusal, upload, discard };
}
