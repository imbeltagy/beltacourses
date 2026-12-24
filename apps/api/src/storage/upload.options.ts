import { tmpdir } from 'node:os';
import { IMAGE_MAX_BYTES, VIDEO_MAX_BYTES } from './storage.constants';

/** For every interceptor that receives an image. */
export const IMAGE_UPLOAD = { limits: { fileSize: IMAGE_MAX_BYTES } };

/** The file waits on disk, so a video is never whole in memory. */
export const VIDEO_UPLOAD = {
  dest: tmpdir(),
  limits: { fileSize: VIDEO_MAX_BYTES, files: 1 },
};
