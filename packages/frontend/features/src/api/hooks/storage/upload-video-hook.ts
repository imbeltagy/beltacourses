"use client";

import { useMutation } from "@tanstack/react-query";
import { uploadVideoAction } from "../../actions/storage/upload-video-action";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useUploadVideo() {
  return useMutation({
    mutationFn: ({
      file,
      ...options
    }: { file: File } & Parameters<typeof uploadVideoAction>[1]) =>
      uploadVideoAction(file, options),
  });
}
