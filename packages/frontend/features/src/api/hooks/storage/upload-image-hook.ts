"use client";

import { useMutation } from "@tanstack/react-query";
import { uploadImageAction } from "../../actions/storage/upload-image-action";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useUploadImage() {
  return useMutation({ mutationFn: uploadImageAction });
}
