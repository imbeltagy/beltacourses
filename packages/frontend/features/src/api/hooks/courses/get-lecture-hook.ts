"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getLectureAction } from "../../actions/courses/get-lecture-action";
import { queryKeys } from "../../query-keys";

export function useGetLecture(lectureId: string) {
  return useQuery({
    queryKey: queryKeys.courses.lecture(lectureId),
    queryFn: () => unwrap(getLectureAction(lectureId)),
    // The editor starts from this, so it must not be an old copy.
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
  });
}
