/** `file`, `name` and `size` are known only for a video uploaded on this page. */
export type VideoValue = {
  id: string;
  name?: string;
  size?: number;
  file?: File;
};
