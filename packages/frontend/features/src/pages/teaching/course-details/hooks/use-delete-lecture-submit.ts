"use client";

import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useDeleteLecture } from "../../../../api/hooks/courses/delete-lecture-hook";
import { releaseGuardEntry } from "../../../../components/unsaved-changes/history-guard";
import { useQueryState } from "../../../../hooks/use-query-state";
import { localizeError } from "../../../../utils/localize-error";

export function useDeleteLectureSubmit({
  courseId,
  lectureId,
  onDone,
}: {
  courseId: string;
  lectureId: string;
  onDone: () => void;
}) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { setQuery } = useQueryState();
  const { mutateAsync, isPending } = useDeleteLecture(courseId);

  async function remove() {
    const result = await mutateAsync(lectureId);
    onDone();

    if (!result.success) {
      toast.danger(localizeError(tErrors, result.error, "deleteLecture"));
      return;
    }

    toast.success(tActions("lectureDeleted"));
    releaseGuardEntry(() =>
      setQuery({ lecture: undefined, module: undefined }),
    );
  }

  return { remove, isPending };
}
