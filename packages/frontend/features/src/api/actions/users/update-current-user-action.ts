import { ApiClient } from "@repo/frontend/utils/api-client";
import { patchMyProfileEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { UpdateCurrentUserInput, User } from "../../../types/api/users";
import { uploadAvatar } from "../utils/upload-avatar";
import { uploadNewImage } from "../utils/upload-new-image";

export async function updateCurrentUserAction(
  input: UpdateCurrentUserInput,
): Promise<DataResult<User>> {
  const { avatar, ...fields } = input;
  const image = await uploadNewImage(avatar, uploadAvatar);
  if (!image.success) return image;

  const result = await ApiClient.patch<User>(patchMyProfileEndpoint(), {
    ...fields,
    avatar_id: image.data,
  });

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
