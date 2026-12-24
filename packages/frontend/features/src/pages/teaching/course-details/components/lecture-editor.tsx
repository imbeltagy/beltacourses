"use client";

import { useState } from "react";
import { Controller, useFormState } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { RHFCheckbox } from "@repo/frontend/components/form/rhf-checkbox";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { RHFMarkdownEditor } from "@repo/frontend/components/form/rhf-markdown-editor";
import { useGetLectureVideo } from "../../../../api/hooks/courses/get-lecture-video-hook";
import { ConfirmDialog } from "../../../../components/confirm-dialog";
import { UnsavedChanges } from "../../../../components/unsaved-changes";
import { useUploadContentImage } from "../../../../hooks/use-upload-content-image";
import { VideoField } from "../../../../components/video-field";
import { LECTURE_CONTENT_MAX_LENGTH } from "../../../../configs/courses";
import { useBusyUploads } from "../../../../hooks/use-busy-uploads";
import type { Lecture } from "../../../../types/api/courses";
import { useDeleteLectureSubmit } from "../hooks/use-delete-lecture-submit";
import { useSaveLectureSubmit } from "../hooks/use-save-lecture-submit";

export function LectureEditor({
  courseId,
  moduleId,
  lecture,
  needsBody,
}: {
  courseId: string;
  moduleId: string;
  /** Left out for a new lecture. */
  lecture?: Lecture;
  /** The course is published, so the lecture cannot be empty. */
  needsBody: boolean;
}) {
  const t = useTranslations("courses.lecture");
  const { form, onSubmit } = useSaveLectureSubmit({
    courseId,
    moduleId,
    lecture,
    needsBody,
  });
  const { isSubmitting, isDirty } = useFormState({ control: form.control });
  const uploads = useBusyUploads();
  const uploadImage = useUploadContentImage();
  const { mutateAsync: getVideo } = useGetLectureVideo(lecture?.id ?? "");
  const title = lecture?.title ?? t("newTitle");
  const hasChanges = isDirty || uploads.isUploading;
  const status = uploads.isUploading
    ? t("waitForUploads")
    : hasChanges
      ? t("unsaved")
      : lecture && t("saved");

  return (
    <Form
      methods={form}
      onSubmit={onSubmit}
      className="flex min-w-0 flex-col gap-4"
    >
      <UnsavedChanges
        isDirty={hasChanges}
        description={t("leaveBody", { title })}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="min-w-0 text-xl font-bold wrap-anywhere">{title}</h2>
        <div className="ms-auto flex items-center gap-2">
          <span className="text-muted text-sm" role="status">
            {status}
          </span>
          {lecture && (
            <DeleteLectureButton courseId={courseId} lecture={lecture} />
          )}
          <Button
            type="submit"
            isPending={isSubmitting}
            isDisabled={uploads.isUploading}
          >
            {t("save")}
          </Button>
        </div>
      </div>

      {needsBody && <p className="text-muted text-sm">{t("needsBody")}</p>}
      <RHFInput name="title" label={t("title")} />
      <RHFInput
        name="description"
        label={t("description")}
        placeholder={t("descriptionPlaceholder")}
      />
      <RHFCheckbox
        name="is_demo"
        label={t("freeDemo")}
        helperText={t("freeDemoHint")}
      />
      <Controller
        control={form.control}
        name="video"
        render={({ field }) => (
          <VideoField
            label={t("video")}
            hint={t("videoHint")}
            form={lecture ? `lecture:${lecture.id}` : `new-lecture:${moduleId}`}
            value={field.value}
            onChange={field.onChange}
            onUploadingChange={uploads.setVideo}
            getSavedSource={lecture?.video_id ? getVideo : undefined}
          />
        )}
      />
      <RHFMarkdownEditor
        name="content"
        label={t("content")}
        onUploadImage={uploadImage}
        onUploadingChange={uploads.setText}
        maxLength={LECTURE_CONTENT_MAX_LENGTH}
      />
    </Form>
  );
}

function DeleteLectureButton({
  courseId,
  lecture,
}: {
  courseId: string;
  lecture: Lecture;
}) {
  const t = useTranslations("courses.lecture");
  const tCommon = useTranslations("common");
  const [isConfirming, setIsConfirming] = useState(false);
  const { remove, isPending } = useDeleteLectureSubmit({
    courseId,
    lectureId: lecture.id,
    onDone: () => setIsConfirming(false),
  });

  return (
    <>
      <Button
        isIconOnly
        variant="ghost"
        aria-label={t("delete")}
        onPress={() => setIsConfirming(true)}
      >
        <Trash2 aria-hidden />
      </Button>
      <ConfirmDialog
        title={t("deleteTitle", { title: lecture.title })}
        description={t("deleteBody")}
        confirmLabel={tCommon("confirmDelete")}
        isOpen={isConfirming}
        isPending={isPending}
        onClose={() => setIsConfirming(false)}
        onConfirm={() => void remove()}
      />
    </>
  );
}
