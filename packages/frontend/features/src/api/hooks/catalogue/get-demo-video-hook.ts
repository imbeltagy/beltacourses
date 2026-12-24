"use client";

import { useMutation } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { getDemoVideoAction } from "../../actions/catalogue/get-demo-video-action";

/** A mutation, so that every play asks for a fresh link and none is cached. */
export function useGetDemoVideo(lectureId: string) {
  return useMutation({
    mutationFn: () => unwrap(getDemoVideoAction(lectureId)),
  });
}
