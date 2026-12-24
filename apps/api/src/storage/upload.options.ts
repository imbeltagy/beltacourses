import {
  FORM_FIELD_MAX_BYTES,
  FORM_FIELDS_MAX,
  IMAGE_MAX_BYTES,
  IMAGES_MAX_COUNT,
  VIDEO_MAX_BYTES,
} from './storage.constants';
import { tempFileStorage } from './temp-file.storage';

/** Busboy refuses the request when the count of parts reaches `parts`, hence the one more. */
function multipartLimits(files: number, fields: number) {
  return {
    files,
    fields,
    fieldSize: FORM_FIELD_MAX_BYTES,
    parts: files + fields + 1,
  };
}

/** For a form that carries an image, or an avatar and a logo. */
export const IMAGE_UPLOAD = {
  limits: {
    ...multipartLimits(2, FORM_FIELDS_MAX),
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
