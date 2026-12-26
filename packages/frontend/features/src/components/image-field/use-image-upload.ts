"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { SavedImage } from "@repo/frontend/components/form/image-input";
import { useUploadImage } from "../../api/hooks/storage/upload-image-hook";
import { localizeError } from "../../utils/localize-error";

/** Uploads the picked image at once. A newer pick makes an older answer worthless. */
export function useImageUpload(
  onUploaded: (image: SavedImage) => void,
  onUploadingChange: (isUploading: boolean) => void,
) {
  const tErrors = useTranslations("errors");
  const { mutateAsync } = useUploadImage();
  const [pending, setPending] = useState<{ file: File; error?: string }>();
  const latestRef = useRef(0);
  const isUploading = !!pending && !pending.error;

  useEffect(() => {
    onUploadingChange(isUploading);
    return () => onUploadingChange(false);
  }, [isUploading, onUploadingChange]);

  async function upload(file: File) {
    const id = ++latestRef.current;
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
    onUploaded(result.data);
  }

  function discard() {
    latestRef.current += 1;
    setPending(undefined);
  }

  return { pending, isUploading, upload, discard };
}
