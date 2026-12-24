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
  onFailed,
}: {
  courseId: string;
  returnTo: string;
  onFailed: () => void;
}) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const router = useRouter();
  const { mutateAsync: deleteCourse } = useDeleteCourse(courseId);
  const [isPending, setIsPending] = useState(false);

  async function remove() {
    setIsPending(true);
    const result = await deleteCourse();

    if (!result.success) {
      setIsPending(false);
      toast.danger(localizeError(tErrors, result.error, "deleteCourse"));
      onFailed();
      return;
    }

    toast.success(tActions("courseDeleted"));
    router.replace(returnTo);
  }

  return { remove, isPending };
}
