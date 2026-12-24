/** A file waiting in a temporary place on disk. */
export type FileOnDisk = {
  path: string;
  originalname: string;
  size: number;
};
