import type { DataResult } from "../../../types/action";
import type { ImageChange, UploadedImage } from "../../../types/api/storage";

/**
 * The id the API takes for a form's image: a file is uploaded first, `null`
 * removes the image, and an image that did not change has no id to send.
 */
export async function uploadNewImage(
  image: ImageChange | undefined,
  upload: (file: File) => Promise<DataResult<UploadedImage>>,
): Promise<DataResult<string | null | undefined>> {
  if (image === null) return { success: true, data: null };
  if (!(image instanceof File)) return { success: true, data: undefined };

  const result = await upload(image);
  if (!result.success) return result;

  return { success: true, data: result.data.id };
}
