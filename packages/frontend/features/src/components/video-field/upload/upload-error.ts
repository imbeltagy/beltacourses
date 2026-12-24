/** Carries an `error` code for `localizeError`. */
export class UploadError extends Error {
  constructor(readonly code: string) {
    super(code);
    this.name = "UploadError";
  }
}
