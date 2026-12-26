/** The same limits as the upload service. */
export const IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export const isAcceptedImage = ({ type, size }: File) =>
  IMAGE_TYPES.includes(type) && size <= IMAGE_MAX_BYTES;
