"use client";

import { useState } from "react";
import type { SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useSetCoursePrice } from "../../../../api/hooks/courses/set-course-price-hook";
import { useUpdateCourse } from "../../../../api/hooks/courses/update-course-hook";
import { useSubmitOnce } from "../../../../hooks/use-submit-once";
import type {
  CourseDetails,
  UpdateCourseInput,
} from "../../../../types/api/courses";
import { localizeError } from "../../../../utils/localize-error";
import { inputToCents } from "../../../../utils/price";
import type { EditCourseInputs } from "./edit-course-schema";
import { useEditCourseForm } from "./use-edit-course-form";

/** Details and price are two requests with their own permissions, so only what changed is sent. */
export function useEditCourseSubmit({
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
  // Compared with what the form opened with: a refetch must not turn old text into a change.
  const [opened] = useState(course);
  const form = useEditCourseForm(opened);

  const submit: SubmitHandler<EditCourseInputs> = async (values) => {
    const details = changedDetails(opened, values);
    if (Object.keys(details).length > 0) {
      const result = await updateCourse(details);
      if (!result.success) return showError(result.error);
    }

    const cents = values.price === "" ? null : inputToCents(values.price);
    if (cents !== null && cents !== opened.price_cents) {
      const result = await setPrice(cents);
      if (!result.success) return showError(result.error);
    }

    toast.success(tActions("courseSaved"));
    onSaved();
  };

  function showError(error: string) {
    form.setError("root", {
      message: localizeError(tErrors, error, "updateCourse"),
    });
  }

  return { form, onSubmit: form.handleSubmit(useSubmitOnce(submit)) };
}

function changedDetails(
  course: CourseDetails,
  { title, description, thumbnail }: EditCourseInputs,
): UpdateCourseInput {
  return {
    ...(title !== course.title && { title }),
    ...(description !== course.description && { description }),
    ...(thumbnail &&
      thumbnail.id !== course.thumbnail.id && { thumbnail_id: thumbnail.id }),
  };
}
