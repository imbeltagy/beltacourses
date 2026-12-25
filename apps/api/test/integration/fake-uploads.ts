import { AppException, ErrorCode } from '@repo/backend/errors';
import type { FileToUpload } from '@repo/backend/multipart';
import type {
  ClaimedFile,
  ClaimRequest,
  FileLink,
  PlaybackUrl,
} from '@repo/backend/uploads-contract';
import { randomUUID } from 'node:crypto';

type FakeFile = {
  id: string;
  url: string;
  name: string;
  uploaded_by: string | null;
  claimed_by?: string;
  linked_at: Date | null;
  released: boolean;
};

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

  claim({ user_id, at, ids = [] }: ClaimRequest): Promise<ClaimedFile[]> {
    return Promise.resolve(
      this.of(ids).map((file) => {
        const fresh = file.uploaded_by === user_id && !file.linked_at;
        if (!fresh && file.claimed_by !== user_id) {
          throw new AppException(ErrorCode.FILE_ALREADY_USED);
        }
        Object.assign(file, {
          uploaded_by: null,
          claimed_by: user_id,
          linked_at: new Date(at),
        });
        return { id: file.id, url: file.url, fresh };
      }),
    );
  }

  unclaim(ids: string[], userId: string): Promise<void> {
    for (const file of this.of(ids)) {
      file.uploaded_by = userId;
      delete file.claimed_by;
      file.linked_at = null;
    }
    return Promise.resolve();
  }

  link(ids: string[], at: Date): Promise<void> {
    for (const file of this.of(ids)) {
      file.linked_at = at;
      file.released = false;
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
