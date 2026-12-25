"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { removeSavedCourseAction } from "../../actions/learning/remove-saved-course-action";
import { saveCourseAction } from "../../actions/learning/save-course-action";
import { queryKeys } from "../../query-keys";

const MUTATION_KEY = ["toggle-saved-course"];

/** Saves or removes a course, showing it at once and undoing it when refused. */
export function useToggleSavedCourse(courseId: string) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.learning.savedIds();
  const put = (isSaved: boolean) =>
    queryClient.setQueryData<string[]>(queryKey, (ids) => {
      if (!ids) return ids;
      const others = ids.filter((id) => id !== courseId);

      return isSaved ? [...others, courseId] : others;
    });

  const mutation = useMutation({
    mutationKey: MUTATION_KEY,
    // Requests about one course go one after the other, in the order pressed.
    scope: { id: `saved-course-${courseId}` },
    mutationFn: (isSaved: boolean) =>
      isSaved ? saveCourseAction(courseId) : removeSavedCourseAction(courseId),
    onMutate: async (isSaved) => {
      await queryClient.cancelQueries({ queryKey });
      put(isSaved);
    },
    onSuccess: (result, isSaved) => {
      if (!result.success) put(!isSaved);
    },
    onSettled: () => {
      // A refetch in the middle of several presses would undo the later ones.
      if (queryClient.isMutating({ mutationKey: MUTATION_KEY }) > 1) return;
      void queryClient.invalidateQueries({
        queryKey: queryKeys.learning.saved(),
      });
    },
  });

  // Read from the cache, because a second press can come before the next render.
  const toggle = () =>
    mutation.mutateAsync(
      !queryClient.getQueryData<string[]>(queryKey)?.includes(courseId),
    );

  return { toggle };
}
