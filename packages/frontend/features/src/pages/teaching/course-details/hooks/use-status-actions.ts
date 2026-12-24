"use client";

import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { usePublishCourse } from "../../../../api/hooks/courses/publish-course-hook";
import { useUnpublishCourse } from "../../../../api/hooks/courses/unpublish-course-hook";
import { localizeError } from "../../../../utils/localize-error";

export function useStatusActions(courseId: string) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const publishing = usePublishCourse();
  const unpublishing = useUnpublishCourse();

  async function publish() {
    const result = await publishing.mutateAsync(courseId);

    if (result.success) toast.success(tActions("coursePublished"));
    else
      toast.danger(localizeError(tErrors, result.error, "changeCourseStatus"));
  }

  async function unpublish() {
    const result = await unpublishing.mutateAsync(courseId);

    if (result.success) toast.success(tActions("courseUnpublished"));
    else
      toast.danger(localizeError(tErrors, result.error, "changeCourseStatus"));
  }

  return {
    publish,
    unpublish,
    isPublishing: publishing.isPending,
    isUnpublishing: unpublishing.isPending,
  };
}
