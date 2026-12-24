"use client";

import { useMutation } from "@tanstack/react-query";
import { startUploadAction } from "../../actions/storage/start-upload-action";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useStartUpload() {
  return useMutation({ mutationFn: startUploadAction });
}
