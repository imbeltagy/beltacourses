"use client";

import { useMutation } from "@tanstack/react-query";
import { completeLectureAction } from "../../actions/learning/complete-lecture-action";
import { useApplyProgress } from "./apply-progress";

export function useCompleteLecture(courseId: string) {
  const applyProgress = useApplyProgress(courseId);

  return useMutation({
    mutationFn: (lectureId: string) => completeLectureAction(lectureId),
    onSuccess: applyProgress,
  });
}
