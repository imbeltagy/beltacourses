"use client";

import { useMutation } from "@tanstack/react-query";
import { cancelUploadAction } from "../../actions/storage/cancel-upload-action";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useCancelUpload() {
  return useMutation({ mutationFn: cancelUploadAction });
}
