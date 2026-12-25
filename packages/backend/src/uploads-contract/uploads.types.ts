// What the upload service and its callers say to each other.

/** A public file: its id and where to fetch it. */
export type FileLink = { id: string; url: string };

/** What a file is taken for. A claimed file can be claimed again for the same only. */
export type ClaimPurpose = 'avatar' | 'logo' | 'course';

/** Takes files a user uploaded, by id or by URL, for something about to be saved. */
export type ClaimRequest = {
  user_id: string;
  purpose: ClaimPurpose;
  type: 'image' | 'video';
  at: Date | string;
  ids?: string[];
  urls?: string[];
};

export type ClaimedFile = {
  id: string;
  /** `null` for a private file. */
  url: string | null;
  /** False when an earlier try had claimed it: something saved may use it already. */
  fresh: boolean;
};

export type PlaybackUrl = { url: string; expires_at: Date };
