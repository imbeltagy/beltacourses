import { ApiClient } from "@repo/frontend/utils/api-client";
import { patchUserByIdEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { UpdateUserInput, User } from "../../../types/api/users";
import { uploadImageAction } from "../storage/upload-image-action";
import { uploadNewImage } from "../utils/upload-new-image";

export async function updateUserAction(
  id: string,
  input: UpdateUserInput,
): Promise<DataResult<User>> {
  const { avatar, ...fields } = input;
  const image = await uploadNewImage(avatar, uploadImageAction);
  if (!image.success) return image;

  const result = await ApiClient.patch<User>(patchUserByIdEndpoint(id), {
    ...fields,
    avatar_id: image.data,
  });

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
