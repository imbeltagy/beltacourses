import { ApiClient } from "@repo/frontend/utils/api-client";
import { postUploadAvatarEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { UploadedImage } from "../../../types/api/storage";

/** For one's own profile, which needs no confirmed email. */
export async function uploadAvatar(
  file: File,
): Promise<DataResult<UploadedImage>> {
  const body = new FormData();
  body.set("file", file);

  const result = await ApiClient.post<UploadedImage>(
    postUploadAvatarEndpoint(),
    body,
  );

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
