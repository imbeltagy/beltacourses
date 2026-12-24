// What the upload service and its callers say to each other.

/** A public file: its id and where to fetch it. */
export type FileLink = { id: string; url: string };

/** What another app may know about a file it was given the id or the url of. */
export type StoredFile = {
  id: string;
  url: string | null;
  visibility: 'public' | 'private';
  mime_type: string;
  uploaded_by: string | null;
  linked_at: Date | string | null;
};

export type PlaybackUrl = { url: string; expires_at: Date };
