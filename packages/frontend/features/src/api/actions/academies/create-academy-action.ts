import { ApiClient } from "@repo/frontend/utils/api-client";
import { postCreateAcademyEndpoint } from "../../../configs/endpoints";
import type { DataResult } from "../../../types/action";
import type { Academy, CreateAcademyInput } from "../../../types/api/academies";
import { uploadImageAction } from "../storage/upload-image-action";
import { uploadNewImage } from "../utils/upload-new-image";

export async function createAcademyAction(
  input: CreateAcademyInput,
): Promise<DataResult<Academy>> {
  const { logo, ...fields } = input;
  const image = await uploadNewImage(logo, uploadImageAction);
  if (!image.success) return image;

  const result = await ApiClient.post<Academy>(postCreateAcademyEndpoint(), {
    ...fields,
    logo_id: image.data,
  });

  if (!result.success) return { success: false, error: result.error };

  return { success: true, data: result.data };
}
