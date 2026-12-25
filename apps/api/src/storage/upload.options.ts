import {
  FORM_FIELDS_MAX,
  IMAGE_MAX_BYTES,
  multipartLimits,
} from '@repo/backend/multipart';

/** For a sign-up form, which carries an image, or an avatar and a logo. */
export const IMAGE_UPLOAD = {
  limits: {
    ...multipartLimits(2, FORM_FIELDS_MAX),
    fileSize: IMAGE_MAX_BYTES,
  },
};
