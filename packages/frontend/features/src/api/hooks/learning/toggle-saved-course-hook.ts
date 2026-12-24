"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CatalogueCourse } from "../../../types/api/catalogue";
import { removeSavedCourseAction } from "../../actions/learning/remove-saved-course-action";
import { saveCourseAction } from "../../actions/learning/save-course-action";
import { queryKeys } from "../../query-keys";

const MUTATION_KEY = ["toggle-saved-course"];

/** Saves or removes a course, showing it at once and undoing it when refused. */
export function useToggleSavedCourse(course: CatalogueCourse) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.learning.saved();
  const put = (isSaved: boolean) =>
    queryClient.setQueryData<CatalogueCourse[]>(queryKey, (courses) => {
      if (!courses) return courses;
      const others = courses.filter(({ id }) => id !== course.id);

      return isSaved ? [course, ...others] : others;
    });

  const mutation = useMutation({
    mutationKey: MUTATION_KEY,
    // Requests about one course go one after the other, in the order pressed.
    scope: { id: `saved-course-${course.id}` },
    mutationFn: (isSaved: boolean) =>
      isSaved
        ? saveCourseAction(course.id)
        : removeSavedCourseAction(course.id),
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
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  // Read from the cache, because a second press can come before the next render.
  const toggle = () =>
    mutation.mutateAsync(
      !queryClient
        .getQueryData<CatalogueCourse[]>(queryKey)
        ?.some(({ id }) => id === course.id),
    );

  return { toggle };
}
