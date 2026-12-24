import type { FileMetadata } from '@repo/db';

/** A public file: its id and where to fetch it. */
export type FileLink = { id: string; url: string };

/** What another module may know about a file it was given the id or the url of. */
export type StoredFile = Pick<
  FileMetadata,
  'id' | 'url' | 'visibility' | 'mime_type' | 'uploaded_by'
>;

export type PlaybackUrl = { url: string; expires_at: Date };

/** A file as handed over by the caller. Framework-agnostic on purpose — the package
 *  must not depend on Express/Multer shapes leaking into its public API. */
export interface FileToUpload {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

/** A file waiting in a temporary place on disk. */
export type FileOnDisk = {
  path: string;
  originalname: string;
  size: number;
};
