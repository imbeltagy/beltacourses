"use client";

import { useMutation } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getLectureVideoAction } from "../../actions/courses/get-lecture-video-action";

/** A mutation, so that every play asks for a fresh link and none is cached. */
export function useGetLectureVideo(lectureId: string) {
  return useMutation({
    mutationFn: () => unwrap(getLectureVideoAction(lectureId)),
  });
}
