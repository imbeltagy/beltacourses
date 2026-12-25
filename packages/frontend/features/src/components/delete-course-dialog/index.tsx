"use client";

import { useTranslations } from "next-intl";
import type { Course } from "../../types/api/courses";
import { ConfirmDialog } from "../confirm-dialog";
import { useDeleteCourseSubmit } from "./use-delete-course-submit";

/** Mount it only while it is open. */
export function DeleteCourseDialog({
  course,
  returnTo,
  onClose,
}: {
  course: Pick<Course, "id" | "title">;
  /** The page to open once the course is gone. Leave it out to stay on a list. */
  returnTo?: string;
  onClose: () => void;
}) {
  const t = useTranslations("courses.delete");
  const tCommon = useTranslations("common");
  const { remove, isPending } = useDeleteCourseSubmit({
    courseId: course.id,
    returnTo,
    onClose,
  });

  return (
    <ConfirmDialog
      title={t("title", { title: course.title })}
      description={t("body")}
      confirmLabel={tCommon("confirmDelete")}
      isOpen
      isPending={isPending}
      onClose={onClose}
      onConfirm={() => void remove()}
    />
  );
}
