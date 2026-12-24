"use client";

import { Controller, useFormContext } from "react-hook-form";
import { useTranslations } from "next-intl";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { RHFMarkdownEditor } from "@repo/frontend/components/form/rhf-markdown-editor";
import { INTRODUCTION_MAX_LENGTH } from "../../configs/courses";
import type { useBusyUploads } from "../../hooks/use-busy-uploads";
import { ImageField } from "../image-field";
import { useUploadContentImage } from "../upload-images";
import { VideoField } from "../video-field";

export function CourseFields({
  uploads,
  getSavedIntroVideo,
}: {
  uploads: ReturnType<typeof useBusyUploads>;
  getSavedIntroVideo?: () => Promise<{ url: string }>;
}) {
  const t = useTranslations("courses.form");
  const { control } = useFormContext();
  const uploadImage = useUploadContentImage();

  return (
    <>
      <RHFInput name="title" label={t("title")} />
      <RHFInput
        name="description"
        label={t("description")}
        multiline
        rows={4}
      />
      <Controller
        control={control}
        name="thumbnail"
        render={({ field, fieldState }) => (
          <ImageField
            label={t("thumbnail")}
            value={field.value}
            onChange={field.onChange}
            onUploadingChange={uploads.setThumbnail}
            errorMessage={fieldState.error?.message}
          />
        )}
      />
      <RHFMarkdownEditor
        name="introduction"
        label={t("introduction")}
        onUploadImage={uploadImage}
        onUploadingChange={uploads.setText}
        maxLength={INTRODUCTION_MAX_LENGTH}
      />
      <Controller
        control={control}
        name="intro_video"
        render={({ field }) => (
          <VideoField
            label={t("introVideo")}
            hint={t("introVideoHint")}
            value={field.value}
            onChange={field.onChange}
            onUploadingChange={uploads.setVideo}
            getSavedSource={getSavedIntroVideo}
          />
        )}
      />
    </>
  );
}
