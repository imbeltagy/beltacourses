import { randomUUID } from 'node:crypto';
import type { FileVisibility } from '../../../generated/prisma/client';
import { extensionOf, type FileType } from './file-type.util';

/** `public/2026/08/<uuid>.png` */
export function generateKey(
  visibility: FileVisibility,
  type: FileType,
): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${visibility}/${year}/${month}/${randomUUID()}${extensionOf(type)}`;
}
