import type { StartedUpload } from "../../../types/api/storage";

/** What this browser remembers of an unfinished upload. */
export type StoredUpload = StartedUpload & {
  name: string;
  size: number;
  /** With the name and the size, tells the same file from another one. */
  last_modified: number;
};

/** One upload per form, and never shown to another user of this browser. */
const keyOf = (userId: string, form: string) =>
  `video-upload:${userId}:${form}`;

// The storage may be full or turned off: the upload then works, without going on after a reload.
export function readStoredUpload(
  userId: string,
  form: string,
): StoredUpload | undefined {
  try {
    const stored = localStorage.getItem(keyOf(userId, form));
    return stored ? (JSON.parse(stored) as StoredUpload) : undefined;
  } catch {
    return undefined;
  }
}

export function storeUpload(
  userId: string,
  form: string,
  upload: StoredUpload,
) {
  try {
    localStorage.setItem(keyOf(userId, form), JSON.stringify(upload));
  } catch {
    return;
  }
}

/** Leaves an upload that another tab started for the same form. */
export function forgetUpload(userId: string, form: string, id: string) {
  if (readStoredUpload(userId, form)?.id !== id) return;
  localStorage.removeItem(keyOf(userId, form));
}

export const isSameFile = (upload: StoredUpload, file: File) =>
  file.name === upload.name &&
  file.size === upload.size &&
  file.lastModified === upload.last_modified;
