import { ApiClient } from "@repo/frontend/utils/api-client";
import { postUploadPartsEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { SentPart } from "../../../types/api/storage";

export async function recordPartsAction(
  uploadId: string,
  parts: SentPart[],
): Promise<DataResult<undefined>> {
  const result = await ApiClient.post(postUploadPartsEndpoint(uploadId), {
    parts,
  });

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: undefined };
}
