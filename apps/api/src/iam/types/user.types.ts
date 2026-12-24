import type { FileToUpload } from '../../storage/storage.types';

/** An academy created together with its owner's account. */
export type NewAcademy = {
  name: string;
  description?: string;
  logo?: FileToUpload;
};
