"use client";

import { useMutation } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getIntroVideoAction } from "../../actions/courses/get-intro-video-action";

/** A mutation, so that every play asks for a fresh link and none is cached. */
export function useGetIntroVideo(courseId: string) {
  return useMutation({
    mutationFn: () => unwrap(getIntroVideoAction(courseId)),
  });
}
