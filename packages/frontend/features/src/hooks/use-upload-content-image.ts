"use client";

import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useUploadImage } from "../api/hooks/storage/upload-image-hook";
import { isAcceptedImage } from "../utils/is-accepted-image";
import { localizeError } from "../utils/localize-error";

/** Uploads an image of a Markdown text. A refusal is told in a toast and rejects, so the text offers a retry. */
export function useUploadContentImage() {
  const t = useTranslations("courses.upload");
  const tErrors = useTranslations("errors");
  const { mutateAsync } = useUploadImage();

  return async (file: File) => {
    if (!isAcceptedImage(file)) {
      toast.danger(t("imageRules"));
      throw new Error("IMAGE_REFUSED");
    }

    const result = await mutateAsync(file);
    if (!result.success) {
      toast.danger(localizeError(tErrors, result.error, "uploadFile"));
      throw new Error(result.error);
    }

    return result.data;
  };
}
