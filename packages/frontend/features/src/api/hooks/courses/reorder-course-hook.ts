"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  CourseDetails,
  OutlineModule,
} from "../../../types/api/courses";
import { reorderCourseAction } from "../../actions/courses/reorder-course-action";
import { queryKeys } from "../../query-keys";

const toOutline = (modules: OutlineModule[]) =>
  modules.map(({ id, lectures }) => ({
    id,
    lecture_ids: lectures.map((lecture) => lecture.id),
  }));

/** Shows the new order at once, and asks the server for its own afterwards. */
export function useReorderCourse(courseId: string) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.courses.detail(courseId);

  return useMutation({
    mutationFn: (modules: OutlineModule[]) =>
      reorderCourseAction(courseId, toOutline(modules)),
    // Moves go to the server one after another, in the order they were made.
    scope: { id: `course-outline-${courseId}` },
    onMutate: async (modules) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<CourseDetails>(
        queryKey,
        (course) => course && { ...course, modules },
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
}
