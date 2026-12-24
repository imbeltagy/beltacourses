"use client";

import { useFormState } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { guardLeave } from "@repo/frontend/utils/leave-guard";
import { useGetIntroVideo } from "../../../../api/hooks/courses/get-intro-video-hook";
import { CourseFields } from "../../../../components/course-form/course-fields";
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
  const { form, onSubmit } = useUpdateCourseSubmit({
    course,
    onSaved: onClose,
  });
  const { isSubmitting, isDirty } = useFormState({ control: form.control });
  const uploads = useBusyUploads();
  const { mutateAsync: getIntroVideo } = useGetIntroVideo(course.id);

  return (
    <Form
      methods={form}
      onSubmit={onSubmit}
      className="flex max-w-2xl flex-col gap-4"
    >
      <UnsavedChanges
        isDirty={isDirty || uploads.isUploading}
        description={t("leave.body", { title: course.title })}
      />
      <CourseFields
        uploads={uploads}
        getSavedIntroVideo={course.intro_video_id ? getIntroVideo : undefined}
      />
      {course.permissions.includes("courses:set_price") && (
        <RHFInput
          name="price"
          label={t("form.price")}
          helperText={t("form.priceHint")}
          inputMode="decimal"
          dir="ltr"
        />
      )}
      {uploads.isUploading && (
        <p className="text-muted text-sm" role="status">
          {t("form.waitForUploads")}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          isPending={isSubmitting}
          isDisabled={!isDirty || uploads.isUploading}
        >
          {tCommon("saveChanges")}
        </Button>
        <Button
          variant="tertiary"
          isDisabled={isSubmitting}
          onPress={() => guardLeave(onClose)}
        >
          {tCommon("cancel")}
        </Button>
      </div>
    </Form>
  );
}
