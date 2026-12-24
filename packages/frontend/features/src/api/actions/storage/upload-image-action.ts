import { ApiClient } from "@repo/frontend/utils/api-client";
import { postUploadImagesEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { UploadedImage } from "../../../types/api/storage";

export async function uploadImageAction(
  file: File,
): Promise<DataResult<UploadedImage>> {
  const body = new FormData();
  body.set("files", file);

  const result = await ApiClient.post<UploadedImage[]>(
    postUploadImagesEndpoint(),
    body,
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data[0]! };
}
