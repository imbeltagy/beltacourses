"use client";

import type { SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useSetCoursePrice } from "../../../../api/hooks/courses/set-course-price-hook";
import { useUpdateCourse } from "../../../../api/hooks/courses/update-course-hook";
import { releaseGuardEntry } from "../../../../components/unsaved-changes/history-guard";
import type { CourseDetails } from "../../../../types/api/courses";
import { useSubmitOnce } from "../../../../hooks/use-submit-once";
import { localizeError } from "../../../../utils/localize-error";
import { inputToCents } from "../../../../utils/price";
import type { EditCourseInputs } from "./edit-course-schema";
import { useEditCourseForm } from "./use-edit-course-form";

export function useUpdateCourseSubmit({
  course,
  onSaved,
}: {
  course: CourseDetails;
  onSaved: () => void;
}) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: updateCourse } = useUpdateCourse(course.id);
  const { mutateAsync: setPrice } = useSetCoursePrice(course.id);
  const form = useEditCourseForm(course);

  function showError(error: string) {
    form.setError("root", {
      message: localizeError(tErrors, error, "updateCourse"),
    });
    window.scrollTo({ top: 0 });
  }

  const submit: SubmitHandler<EditCourseInputs> = async ({
    title,
    description,
    thumbnail,
    introduction,
    intro_video,
    price,
  }) => {
    // The schema requires it.
    if (!thumbnail) return;

    const updated = await updateCourse({
      title,
      description,
      thumbnail_id: thumbnail.id,
      introduction,
      intro_video_id: intro_video?.id ?? null,
    });
    if (!updated.success) return showError(updated.error);

    if (price && inputToCents(price) !== course.price_cents) {
      const priced = await setPrice(inputToCents(price));
      if (!priced.success) return showError(priced.error);
    }

    toast.success(tActions("courseSaved"));
    releaseGuardEntry(onSaved);
  };

  return { form, onSubmit: form.handleSubmit(useSubmitOnce(submit)) };
}
