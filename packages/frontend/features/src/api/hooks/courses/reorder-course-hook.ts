"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CourseDetails, OutlineModule } from "../../../types/api/courses";
import { reorderCourseAction } from "../../actions/courses/reorder-course-action";
import { queryKeys } from "../../query-keys";

const toOutline = (modules: OutlineModule[]) =>
  modules.map(({ id, lectures }) => ({
    id,
    lecture_ids: lectures.map((lecture) => lecture.id),
  }));

/**
 * `move` applies a change to the latest order and shows it at once. The server's own order is asked for once no
 * move is waiting, so an earlier answer does not undo a later move.
 */
export function useReorderCourse(
  courseId: string,
  onFailed: (error: string) => void,
) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.courses.detail(courseId);
  const mutationKey = ["reorder-course", courseId];
  const { mutate } = useMutation({
    mutationKey,
    mutationFn: (modules: OutlineModule[]) =>
      reorderCourseAction(courseId, toOutline(modules)),
    // Moves go to the server one after another, in the order they were made.
    scope: { id: `course-outline-${courseId}` },
    onSuccess: (result) => {
      if (!result.success) onFailed(result.error);
    },
    onSettled: () => {
      // This one still counts.
      if (queryClient.isMutating({ mutationKey }) > 1) return;
      return queryClient.invalidateQueries({ queryKey });
    },
  });

  async function move(
    change: (modules: OutlineModule[]) => OutlineModule[] | undefined,
  ) {
    await queryClient.cancelQueries({ queryKey });
    const course = queryClient.getQueryData<CourseDetails>(queryKey);
    const modules = course && change(course.modules);
    if (!modules) return;

    queryClient.setQueryData<CourseDetails>(queryKey, { ...course, modules });
    mutate(modules);
  }

  return { move };
}
