import {
  FORM_FIELD_MAX_BYTES,
  IMAGE_MAX_BYTES,
  multipartLimits,
} from "@repo/backend/multipart";
import { IMAGES_MAX_COUNT, VIDEO_MAX_BYTES } from "./storage.constants";
import { tempFileStorage } from "./temp-file.storage";

export const AVATAR_UPLOAD = {
  limits: { ...multipartLimits(1, 0), fileSize: IMAGE_MAX_BYTES },
};

/** One image and its `id` and `name`. */
export const FORWARDED_IMAGE_UPLOAD = {
  limits: {
    ...multipartLimits(1, 2),
    fieldSize: FORM_FIELD_MAX_BYTES,
    fileSize: IMAGE_MAX_BYTES,
  },
};

export const IMAGE_LIST_UPLOAD = {
  limits: {
    ...multipartLimits(IMAGES_MAX_COUNT, 0),
    fileSize: IMAGE_MAX_BYTES,
  },
};

/** The file waits on disk, so a video is never whole in memory. */
export const VIDEO_UPLOAD = {
  storage: tempFileStorage,
  limits: { ...multipartLimits(1, 0), fileSize: VIDEO_MAX_BYTES },
};
