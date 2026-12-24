"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { useIsSignedIn } from "../../../components/session";
import type { CatalogueCourseDetails } from "../../../types/api/catalogue";
import type { CourseDetails } from "../../../types/api/courses";
import { errorCode } from "../../../utils/action-error";
import { useGetCatalogueCourse } from "../catalogue/get-catalogue-course-hook";
import { useGetCourse } from "../courses/get-course-hook";

/**
 * The public page of a course, or, when it is not public any more, what the person who bought or writes it
 * may still read.
 */
export function useLearnCourse(
  courseId: string,
): UseQueryResult<CatalogueCourseDetails | CourseDetails> {
  const isSignedIn = useIsSignedIn();
  const published = useGetCatalogueCourse(courseId);
  const isHidden = errorCode(published.error) === "COURSE_NOT_FOUND";
  const own = useGetCourse(courseId, { enabled: isSignedIn && isHidden });

  return isSignedIn && isHidden ? own : published;
}
