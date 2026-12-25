import { ApiClient } from "@repo/frontend/utils/api-client";
import { patchAcademyByIdEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Academy, UpdateAcademyInput } from "../../../types/api/academies";
import { uploadImageAction } from "../storage/upload-image-action";
import { uploadNewImage } from "../utils/upload-new-image";

export async function updateAcademyAction(
  id: string,
  input: UpdateAcademyInput,
): Promise<DataResult<Academy>> {
  const { logo, ...fields } = input;
  const image = await uploadNewImage(logo, uploadImageAction);
  if (!image.success) return image;

  const result = await ApiClient.patch<Academy>(patchAcademyByIdEndpoint(id), {
    ...fields,
    logo_id: image.data,
  });

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
