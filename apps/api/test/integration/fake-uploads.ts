import type { FileToUpload } from '@repo/backend/multipart';
import type {
  FileLink,
  PlaybackUrl,
  StoredFile,
} from '@repo/backend/uploads-contract';
import { randomUUID } from 'node:crypto';

type FakeFile = StoredFile & { name: string; released: boolean };

/** The upload service as the API sees it, in memory. Stands in for `UploadsAdapter`. */
export class FakeUploads {
  readonly files = new Map<string, FakeFile>();

  /** A file the upload service already has. */
  add(file: Partial<FakeFile> = {}): { id: string; url: string } {
    const id = file.id ?? randomUUID();
    const url = `https://files.test/${id}.png`;
    this.files.set(id, {
      id,
      url,
      name: id,
      visibility: 'public',
      mime_type: 'image/png',
      uploaded_by: null,
      linked_at: null,
      released: false,
      ...file,
    });
    return { id, url };
  }

  named(name: string): FakeFile[] {
    return [...this.files.values()].filter((file) => file.name === name);
  }

  uploadImage(id: string, file: FileToUpload): Promise<FileLink> {
    return Promise.resolve(this.add({ id, name: file.originalname }));
  }

  find({
    ids = [],
    urls = [],
  }: {
    ids?: string[];
    urls?: string[];
  }): Promise<StoredFile[]> {
    return Promise.resolve(
      [...this.files.values()].filter(
        (file) =>
          !file.released &&
          (ids.includes(file.id) || urls.includes(file.url ?? '')),
      ),
    );
  }

  link(ids: string[], at: Date, soleUse: boolean): Promise<void> {
    for (const file of this.of(ids)) {
      file.linked_at = at;
      file.released = false;
      if (soleUse) file.uploaded_by = null;
    }
    return Promise.resolve();
  }

  release(ids: string[]): Promise<void> {
    for (const file of this.of(ids)) file.released = true;
    return Promise.resolve();
  }

  signPlaybackUrl(id: string): Promise<PlaybackUrl> {
    return Promise.resolve({
      url: `https://files.test/signed/${id}`,
      expires_at: new Date(Date.now() + 60_000),
    });
  }

  private of(ids: string[]): FakeFile[] {
    return ids.flatMap((id) => this.files.get(id) ?? []);
  }
}
