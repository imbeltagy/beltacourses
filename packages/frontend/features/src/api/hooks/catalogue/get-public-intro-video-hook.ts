"use client";

import { useMutation } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getPublicIntroVideoAction } from "../../actions/catalogue/get-public-intro-video-action";

/** A mutation, so that every play asks for a fresh link and none is cached. */
export function useGetPublicIntroVideo(courseId: string) {
  return useMutation({
    mutationFn: () => unwrap(getPublicIntroVideoAction(courseId)),
  });
}
