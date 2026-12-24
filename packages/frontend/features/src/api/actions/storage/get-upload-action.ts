import { ApiClient } from "@repo/frontend/utils/api-client";
import { getUploadByIdEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Upload } from "../../../types/api/storage";

export async function getUploadAction(id: string): Promise<DataResult<Upload>> {
  const result = await ApiClient.get<Upload>(getUploadByIdEndpoint(id), {
    cache: "no-store",
  });

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
