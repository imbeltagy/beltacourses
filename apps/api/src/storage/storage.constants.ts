/** BullMQ queue that carries the cleanup job. */
export const STORAGE_CLEANUP_QUEUE = 'storage-cleanup';

/** Repeatable-job id and cron pattern — Sunday 00:00. */
export const STORAGE_CLEANUP_SCHEDULER_ID = 'storage-weekly-cleanup';
export const STORAGE_CLEANUP_CRON = '0 0 * * 0';

/**
 * Rows fetched per page inside one cleanup run. The run keeps paging until every
 * soft-deleted file is gone.
 */
export const STORAGE_CLEANUP_PAGE_SIZE = 100;

/**
 * A file stays this long after its delete, so that a save that was already under way can
 * still bring it back.
 */
export const PURGE_GRACE_MS = 60 * 60 * 1000;

/** How long a file may stay unused before the cleanup removes it. */
export const UNLINKED_FILE_TTL_DAYS = 7;

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGES_MAX_COUNT = 10;
export const VIDEO_MAX_BYTES = 200 * 1024 * 1024;

export const FORM_FIELDS_MAX = 20;
/** Room for the longest text field, 1000 characters of up to 4 bytes each. */
export const FORM_FIELD_MAX_BYTES = 16 * 1024;

export const UPLOAD_THROTTLE_LIMIT = 30;
export const UPLOAD_THROTTLE_TTL = 60_000; // In milliseconds

export const VIDEO_URL_TTL_SECONDS = process.env.VIDEO_URL_TTL_SECONDS;
export const DEFAULT_VIDEO_URL_TTL_SECONDS = 15 * 60;
