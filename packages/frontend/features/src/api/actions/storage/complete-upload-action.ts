import { ApiClient } from "@repo/frontend/utils/api-client";
import { postCompleteUploadEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { UploadedVideo } from "../../../types/api/storage";

export async function completeUploadAction(
  id: string,
): Promise<DataResult<UploadedVideo>> {
  const result = await ApiClient.post<UploadedVideo>(
    postCompleteUploadEndpoint(id),
    {},
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
