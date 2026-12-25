import type { DataResult } from "../../../types/action";
import type { UploadedImage } from "../../../types/api/storage";

/**
 * The id the API takes for a form's image: the file is uploaded first. No file,
 * no id.
 */
export async function uploadNewImage(
  file: File | undefined,
  upload: (file: File) => Promise<DataResult<UploadedImage>>,
): Promise<DataResult<string | undefined>> {
  if (!file) return { success: true, data: undefined };

  const result = await upload(file);
  if (!result.success) return result;

  return { success: true, data: result.data.id };
}
