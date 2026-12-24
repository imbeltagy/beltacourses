export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const FORM_FIELDS_MAX = 20;
/** Room for the longest text field, 1000 characters of up to 4 bytes each. */
export const FORM_FIELD_MAX_BYTES = 16 * 1024;

/** Busboy refuses the request when the count of parts reaches `parts`, hence the one more. */
export function multipartLimits(files: number, fields: number) {
  return {
    files,
    fields,
    fieldSize: FORM_FIELD_MAX_BYTES,
    parts: files + fields + 1,
  };
}

/** A file as handed over by the caller. Framework-agnostic on purpose. */
export interface FileToUpload {
  buffer: Buffer;
  originalname: string;
  size: number;
}
