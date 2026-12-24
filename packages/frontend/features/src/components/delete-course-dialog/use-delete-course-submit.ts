"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useDeleteCourse } from "../../api/hooks/courses/delete-course-hook";
import { localizeError } from "../../utils/localize-error";

export function useDeleteCourseSubmit({
  courseId,
  returnTo,
  onClose,
}: {
  courseId: string;
  returnTo: string | undefined;
  onClose: () => void;
}) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const router = useRouter();
  const { mutateAsync: deleteCourse } = useDeleteCourse(courseId);
  const [isPending, setIsPending] = useState(false);

  async function remove() {
    setIsPending(true);
    const result = await deleteCourse();

    if (result.success) toast.success(tActions("courseDeleted"));
    else toast.danger(localizeError(tErrors, result.error, "deleteCourse"));

    // Until the other page opens the dialog stays, so that nothing is pressed twice.
    if (result.success && returnTo) {
      router.replace(returnTo);
      return;
    }
    setIsPending(false);
    onClose();
  }

  return { remove, isPending };
}
