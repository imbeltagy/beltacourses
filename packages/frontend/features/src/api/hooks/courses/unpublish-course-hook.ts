"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { unpublishCourseAction } from "../../actions/courses/unpublish-course-action";
import { refreshCourse } from "./refresh-course";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useUnpublishCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (courseId: string) => unpublishCourseAction(courseId),
    // A refused request can also mean that the page is out of date.
    onSettled: (_result, _error, courseId) =>
      refreshCourse(queryClient, courseId),
  });
}
