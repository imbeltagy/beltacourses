/** `name` and `size` are known only for a file uploaded on this page. */
export type ImageValue = {
  id: string;
  url: string;
  name?: string;
  size?: number;
};
