import { ApiClient } from "@repo/frontend/utils/api-client";
import { postStartUploadEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type {
  StartedUpload,
  StartUploadInput,
} from "../../../types/api/storage";

export async function startUploadAction(
  input: StartUploadInput,
): Promise<DataResult<StartedUpload>> {
  const result = await ApiClient.post<StartedUpload>(
    postStartUploadEndpoint(),
    input,
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
