const nameOf = (uploadId: string) => `video-upload:${uploadId}`;

/**
 * Held by the tab that sends an upload, until the returned function is called or the tab is
 * closed. `undefined` when another tab has it.
 */
export async function takeUploadLock(
  uploadId: string,
): Promise<(() => void) | undefined> {
  // `locks` needs HTTPS or localhost.
  if (!navigator.locks) return () => undefined;

  return new Promise((resolve) => {
    void navigator.locks.request(
      nameOf(uploadId),
      { ifAvailable: true },
      (lock) => {
        if (!lock) {
          resolve(undefined);
          return;
        }
        return new Promise<void>((release) => resolve(release));
      },
    );
  });
}

export async function isUploadLocked(uploadId: string): Promise<boolean> {
  if (!navigator.locks) return false;
  const { held } = await navigator.locks.query();
  return !!held?.some(({ name }) => name === nameOf(uploadId));
}

/** Resolves when no other tab sends the upload any more. */
export async function waitForUploadLock(
  uploadId: string,
  signal: AbortSignal,
): Promise<void> {
  await navigator.locks.request(nameOf(uploadId), { signal }, () => undefined);
}
