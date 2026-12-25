import { ApiClient } from "@repo/frontend/utils/api-client";
import { postCreateUserEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { CreateUserInput, User } from "../../../types/api/users";
import { uploadImageAction } from "../storage/upload-image-action";
import { uploadNewImage } from "../utils/upload-new-image";

export async function createUserAction(
  input: CreateUserInput,
  locale?: string,
): Promise<DataResult<User>> {
  const { avatar, ...fields } = input;
  const image = await uploadNewImage(avatar, uploadImageAction);
  if (!image.success) return image;

  const result = await ApiClient.post<User>(
    postCreateUserEndpoint(),
    { ...fields, avatar_id: image.data },
    locale ? { headers: { "Accept-Language": locale } } : undefined,
  );

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: result.data };
}
