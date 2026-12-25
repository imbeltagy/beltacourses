/** The upload service takes up to 100. */
export const PARTS_PER_REQUEST = 20;
/** The same as in the upload service. */
export const UPLOAD_IDLE_MS = 4 * 60 * 60 * 1000;

/** The URL of a part works for an hour. */
export const PART_URL_REUSE_MS = 45 * 60 * 1000;

export const RECORD_PARTS_EVERY_MS = 1000;
export const UPLOAD_RETRY_DELAYS_MS = [1000, 2000, 4000, 8000, 15_000];

/** A connection that broke is tried again for about a quarter of an hour. */
export const NETWORK_RETRY_MS = 15_000;
export const NETWORK_RETRIES_MAX = 40;

/** What Golden Retriever keeps of a file. A larger one has to be picked again. */
export const KEPT_FILE_MAX_BYTES = 10 * 1024 * 1024;
export const RESTORE_TIMEOUT_MS = 3000;

export const PROGRESS_EVERY_MS = 500;
export const SPEED_WINDOW_MS = 10_000;
/** A screen reader hears the progress this often. */
export const ANNOUNCE_EVERY_PERCENT = 25;
