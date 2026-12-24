export type UploadImage = (file: File) => Promise<{ url: string }>;

export type ImageUploadStatus = "uploading" | "failed" | "done";

/**
 * One image on its way to the storage. The image node of the text points to it, so the picture appears wherever
 * the node is by then, also after an undo.
 */
export class ImageUpload {
  url?: string;
  private status: ImageUploadStatus = "uploading";
  private readonly listeners = new Set<() => void>();

  constructor(
    readonly file: File,
    private readonly uploadImage: UploadImage,
  ) {
    void this.start();
  }

  readonly getStatus = () => this.status;

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  readonly retry = () => {
    this.setStatus("uploading");
    void this.start();
  };

  private async start() {
    try {
      const { url } = await this.uploadImage(this.file);
      this.url = url;
      this.setStatus("done");
    } catch {
      this.setStatus("failed");
    }
  }

  private setStatus(status: ImageUploadStatus) {
    this.status = status;
    this.listeners.forEach((listener) => listener());
  }
}
