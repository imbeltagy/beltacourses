export type UploadedImage = { id: string; url: string };

/** What a form does with an image: a new file, the saved one kept, or `null` to remove it. */
export type ImageChange = File | UploadedImage | null;

export type UploadedVideo = { id: string; name: string; size: number };

export type StartUploadInput = { name: string; size: number };

/** Every part has `part_size` bytes, except the last one. */
export type StartedUpload = { id: string; part_size: number };

export type Upload = UploadedVideo & {
  status: "uploading" | "ready";
  /** `null` when the file is ready. */
  part_size: number | null;
  uploaded_parts: number[];
};

export type PartUrl = { part_number: number; url: string };

/** `etag` is what S3 answered. */
export type SentPart = { part_number: number; etag: string };
