"use client";

import { useFormState, useWatch } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { guardLeave } from "@repo/frontend/utils/leave-guard";
import { useGetIntroVideo } from "../../../../api/hooks/courses/get-intro-video-hook";
import { CourseFields } from "../../../../components/course-form/course-fields";
import { FORM_CARD } from "../../../../configs/page-width";
import { UnsavedChanges } from "../../../../components/unsaved-changes";
import { useBusyUploads } from "../../../../hooks/use-busy-uploads";
import type { CourseDetails } from "../../../../types/api/courses";
import { useUpdateCourseSubmit } from "../hooks/use-update-course-submit";

export function EditCourseForm({
  course,
  onClose,
}: {
  course: CourseDetails;
  onClose: () => void;
}) {
  const t = useTranslations("courses");
  const tCommon = useTranslations("common");
  const uploads = useBusyUploads();
  const { form, onSubmit } = useUpdateCourseSubmit({
    course,
    isVideoUploading: uploads.isVideoUploading,
    onSaved: onClose,
  });
  const { control } = form;
  const { isSubmitting, isDirty, defaultValues } = useFormState({ control });
  const video = useWatch({ control, name: "intro_video" });
  const hasNewVideo = !!video && video.id !== defaultValues?.intro_video?.id;
  const status = uploads.isImageUploading
    ? t("form.waitForUploads")
    : hasNewVideo && t("form.saveNewVideo");
  const { mutateAsync: getIntroVideo } = useGetIntroVideo(course.id);

  return (
    <Form
      methods={form}
      onSubmit={onSubmit}
      className={`flex flex-col gap-6 ${FORM_CARD}`}
    >
      <UnsavedChanges
        isDirty={isDirty || uploads.isUploading}
        description={
          isDirty || uploads.isImageUploading
            ? t("leave.body", { title: course.title })
            : t("leave.videoBody")
        }
      />
      <CourseFields
        videoForm={`course:${course.id}`}
        uploads={uploads}
        getSavedIntroVideo={course.intro_video_id ? getIntroVideo : undefined}
      />
      {status && (
        <p className="text-muted text-sm" role="status">
          {status}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          variant="ghost"
          isDisabled={isSubmitting}
          onPress={() => guardLeave(onClose)}
        >
          {tCommon("cancel")}
        </Button>
        <Button
          type="submit"
          isPending={isSubmitting}
          isDisabled={!isDirty || uploads.isImageUploading}
        >
          {tCommon("saveChanges")}
        </Button>
      </div>
    </Form>
  );
}
