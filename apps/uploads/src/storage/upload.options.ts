import {
  FORM_FIELD_MAX_BYTES,
  IMAGE_MAX_BYTES,
  multipartLimits,
} from '@repo/backend/multipart';
import { IMAGES_MAX_COUNT } from './storage.constants';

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
