"use client";

import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useCloseCourse } from "../../api/hooks/courses/close-course-hook";
import type { Course } from "../../types/api/courses";
import { localizeError } from "../../utils/localize-error";
import { ConfirmDialog } from "../confirm-dialog";

export function CloseCourseDialog({
  course,
  isOpen,
  onClose,
}: {
  course: Pick<Course, "id" | "title">;
  isOpen: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("courses.close");
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: closeCourse, isPending } = useCloseCourse();

  async function close() {
    const result = await closeCourse(course.id);

    if (result.success) toast.success(tActions("courseClosed"));
    else
      toast.danger(localizeError(tErrors, result.error, "changeCourseStatus"));
    onClose();
  }

  return (
    <ConfirmDialog
      title={t("title", { title: course.title })}
      description={t("body")}
      confirmLabel={t("confirm")}
      isOpen={isOpen}
      isPending={isPending}
      onClose={onClose}
      onConfirm={() => void close()}
    />
  );
}
