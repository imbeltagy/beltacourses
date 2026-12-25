import {
  FileStatus,
  FileVisibility,
  type FileMetadata,
} from '../../generated/prisma/client';

const DATE = new Date('2026-08-01T00:00:00.000Z');

/** A file row as the repository returns it. */
export const fileRow = (
  overrides: Partial<FileMetadata> = {},
): FileMetadata => ({
  id: 'file-1',
  key: 'public/2026/08/x.png',
  url: 'https://cdn/x.png',
  name: 'x.png',
  size: 1n,
  mime_type: 'image/png',
  bucket: 'bucket',
  status: FileStatus.ready,
  visibility: FileVisibility.public,
  uploaded_by: null,
  claimed_by: null,
  claimed_for: null,
  linked_at: DATE,
  created_at: DATE,
  deleted_at: null,
  purge_claimed_at: null,
  ...overrides,
});
