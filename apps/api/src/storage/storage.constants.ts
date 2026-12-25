export const UPLOADS_API_URL = process.env.UPLOADS_API_URL;
export const UPLOADS_APP_TOKEN_SECRET = process.env.UPLOADS_APP_TOKEN_SECRET;

export const UPLOADS_TIMEOUT_MS = 5_000;
/** An image of up to 5 MB, which the upload service also writes to S3. */
export const UPLOADS_UPLOAD_TIMEOUT_MS = 30_000;
