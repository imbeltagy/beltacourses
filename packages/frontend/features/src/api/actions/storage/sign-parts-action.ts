import { ApiClient } from "@repo/frontend/utils/api-client";
import { postUploadPartUrlsEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { PartUrl } from "../../../types/api/storage";

export async function signPartsAction(
  uploadId: string,
  partNumbers: number[],
): Promise<DataResult<PartUrl[]>> {
  const result = await ApiClient.post<PartUrl[]>(
    postUploadPartUrlsEndpoint(uploadId),
    { part_numbers: partNumbers },
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
