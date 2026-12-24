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

export const IMAGES_MAX_COUNT = 10;

export const UPLOAD_THROTTLE_LIMIT = 30;
export const UPLOAD_THROTTLE_TTL = 60_000; // In milliseconds

export const VIDEO_URL_TTL_SECONDS = process.env.VIDEO_URL_TTL_SECONDS;
export const DEFAULT_VIDEO_URL_TTL_SECONDS = 15 * 60;

export const VIDEO_MAX_BYTES = 5 * 1024 ** 3;

/** S3 takes at least 5 MB, except in the last part, and at most 10,000 parts: 5 GB is 640 of these. */
export const UPLOAD_PART_BYTES = 8 * 1024 * 1024;
export const UPLOAD_PARTS_PER_REQUEST = 100;
export const PART_URL_TTL_SECONDS = 60 * 60;

export const OPEN_UPLOADS_MAX = 10;
/** Starting an upload, signing and recording a part keep it alive. */
export const UPLOAD_IDLE_MS = 4 * 60 * 60 * 1000;
/** When a user has too many open uploads, one that is idle for this long gives way to a new one. */
export const REPLACEABLE_IDLE_MS = 60 * 60 * 1000;
/** Uploads read at once by the clean-up, which goes on until every idle one is gone. */
export const IDLE_UPLOADS_PAGE_SIZE = 100;

/** Room for two uploads at once on a fast connection. */
export const UPLOAD_PARTS_THROTTLE_LIMIT = 600;

export const IDLE_UPLOADS_QUEUE = 'idle-uploads';
export const IDLE_UPLOADS_SCHEDULER_ID = 'idle-uploads-hourly';
export const IDLE_UPLOADS_CRON = '0 * * * *';
