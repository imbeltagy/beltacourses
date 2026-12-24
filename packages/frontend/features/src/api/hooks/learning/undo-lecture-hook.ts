"use client";

import { useMutation } from "@tanstack/react-query";
import { undoLectureAction } from "../../actions/learning/undo-lecture-action";
import { useApplyProgress } from "./apply-progress";

export function useUndoLecture(courseId: string) {
  const applyProgress = useApplyProgress(courseId);

  return useMutation({
    mutationFn: (lectureId: string) => undoLectureAction(lectureId),
    onSuccess: applyProgress,
  });
}
