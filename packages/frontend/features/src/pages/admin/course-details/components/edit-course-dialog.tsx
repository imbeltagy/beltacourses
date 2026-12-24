"use client";

import { Controller } from "react-hook-form";
import { useTranslations } from "next-intl";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { EditDialog } from "../../../../components/edit-dialog";
import { ImageField } from "../../../../components/image-field";
import { useBusyUploads } from "../../../../hooks/use-busy-uploads";
import type { CourseDetails } from "../../../../types/api/courses";
import { useEditCourseSubmit } from "../hooks/use-edit-course-submit";

export function EditCourseDialog({
  course,
  canEditDetails,
  canSetPrice,
  onClose,
}: {
  course: CourseDetails;
  canEditDetails: boolean;
  canSetPrice: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("admin.courses");
  const tForm = useTranslations("courses.form");
  const { form, onSubmit } = useEditCourseSubmit({ course, onSaved: onClose });
  const uploads = useBusyUploads();
  const isLive = course.status === "published";

  return (
    <EditDialog
      title={t("edit")}
      description={isLive ? t("liveHint") : undefined}
      form={form}
      isUploading={uploads.isUploading}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      {canEditDetails && (
        <>
          <RHFInput name="title" label={tForm("title")} />
          <RHFInput
            name="description"
            label={tForm("description")}
            multiline
            rows={4}
          />
        </>
      )}
      {canSetPrice && (
        <RHFInput
          name="price"
          label={tForm("price")}
          helperText={
            isLive
              ? `${tForm("priceHint")} ${t("priceHintLive")}`
              : tForm("priceHint")
          }
          inputMode="decimal"
          dir="ltr"
        />
      )}
      {canEditDetails && (
        <Controller
          control={form.control}
          name="thumbnail"
          render={({ field, fieldState }) => (
            <ImageField
              label={tForm("thumbnail")}
              value={field.value}
              onChange={field.onChange}
              onUploadingChange={uploads.setThumbnail}
              errorMessage={fieldState.error?.message}
            />
          )}
        />
      )}
    </EditDialog>
  );
}
