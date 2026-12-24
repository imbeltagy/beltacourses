import {
  ApiClient,
  type RequestOptions,
} from "@repo/frontend/utils/api-client";
import { postUploadVideoEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { UploadedVideo } from "../../../types/api/storage";

export async function uploadVideoAction(
  file: File,
  {
    signal,
    onUploadProgress,
  }: Pick<RequestOptions, "signal" | "onUploadProgress">,
): Promise<DataResult<UploadedVideo>> {
  const body = new FormData();
  body.set("file", file);

  const result = await ApiClient.post<UploadedVideo>(
    postUploadVideoEndpoint(),
    body,
    { signal, onUploadProgress },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
