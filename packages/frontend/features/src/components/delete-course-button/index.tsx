"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { ConfirmDialog } from "../confirm-dialog";
import type { CourseDetails } from "../../types/api/courses";
import { useDeleteCourseSubmit } from "./use-delete-course-submit";

export function DeleteCourseButton({
  course,
  returnTo,
}: {
  course: CourseDetails;
  /** The page to open once the course is gone. */
  returnTo: string;
}) {
  const t = useTranslations("courses.delete");
  const tCommon = useTranslations("common");
  const [isConfirming, setIsConfirming] = useState(false);
  const { remove, isPending } = useDeleteCourseSubmit({
    courseId: course.id,
    returnTo,
    onFailed: () => setIsConfirming(false),
  });

  return (
    <div>
      <Button variant="danger-soft" onPress={() => setIsConfirming(true)}>
        <Trash2 aria-hidden="true" />
        {t("action")}
      </Button>
      <ConfirmDialog
        title={t("title", { title: course.title })}
        description={t("body")}
        confirmLabel={tCommon("confirmDelete")}
        isOpen={isConfirming}
        isPending={isPending}
        onClose={() => setIsConfirming(false)}
        onConfirm={remove}
      />
    </div>
  );
}
