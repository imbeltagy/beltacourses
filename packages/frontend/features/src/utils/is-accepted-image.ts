import { IMAGE_MAX_BYTES, IMAGE_TYPES } from "../configs/courses";

export const isAcceptedImage = ({ type, size }: File) =>
  IMAGE_TYPES.includes(type) && size <= IMAGE_MAX_BYTES;
