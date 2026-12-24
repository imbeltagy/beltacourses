"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getDemoLectureAction } from "../../actions/catalogue/get-demo-lecture-action";
import { queryKeys } from "../../query-keys";

export function useGetDemoLecture(lectureId: string) {
  return useQuery({
    queryKey: queryKeys.catalogue.demoLecture(lectureId),
    queryFn: () => unwrap(getDemoLectureAction(lectureId)),
  });
}
