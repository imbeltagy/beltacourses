"use client";

import { useEffect, useRef } from "react";
import type { SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useUpdateCourse } from "../../../../api/hooks/courses/update-course-hook";
import { releaseGuardEntry } from "../../../../components/unsaved-changes/history-guard";
import type { CourseDetails } from "../../../../types/api/courses";
import { useSubmitOnce } from "../../../../hooks/use-submit-once";
import { localizeError } from "../../../../utils/localize-error";
import type { EditCourseInputs } from "./edit-course-schema";
import { useEditCourseForm } from "./use-edit-course-form";

export function useUpdateCourseSubmit({
  course,
  isVideoUploading,
  onSaved,
}: {
  course: CourseDetails;
  /** The form stays open for it, also after a save. */
  isVideoUploading: boolean;
  onSaved: () => void;
}) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: updateCourse } = useUpdateCourse(course.id);
  const form = useEditCourseForm(course);
  const isVideoUploadingRef = useRef(isVideoUploading);

  useEffect(() => {
    isVideoUploadingRef.current = isVideoUploading;
  }, [isVideoUploading]);

  function showError(error: string) {
    form.setError("root", {
      message: localizeError(tErrors, error, "updateCourse"),
    });
    window.scrollTo({ top: 0 });
  }

  const submit: SubmitHandler<EditCourseInputs> = async (values) => {
    const typed = JSON.stringify(form.getValues());
    const { title, description, thumbnail, introduction, intro_video } = values;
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

    toast.success(tActions("courseSaved"));
    const hasNewChanges = JSON.stringify(form.getValues()) !== typed;
    if (hasNewChanges || isVideoUploadingRef.current) {
      form.reset(values, { keepValues: hasNewChanges });
      return;
    }
    releaseGuardEntry(onSaved);
  };

  return { form, onSubmit: form.handleSubmit(useSubmitOnce(submit)) };
}
