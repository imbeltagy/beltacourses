/** The same limits as the API. */
export const TITLE_MAX_LENGTH = 150;
export const COURSE_DESCRIPTION_MAX_LENGTH = 2000;
export const DESCRIPTION_MAX_LENGTH = 1000;
export const INTRODUCTION_MAX_LENGTH = 20_000;
export const LECTURE_CONTENT_MAX_LENGTH = 100_000;

export const PAID_PRICE_MIN_CENTS = 100;
export const PRICE_MAX_CENTS = 1_000_000;

export const IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const VIDEO_TYPES = ["video/mp4"];
export const VIDEO_MAX_BYTES = 200 * 1024 * 1024;
