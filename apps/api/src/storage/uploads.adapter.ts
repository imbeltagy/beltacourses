import { Injectable, Logger } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { FileToUpload } from '@repo/backend/multipart';
import type {
  ClaimedFile,
  ClaimRequest,
  FileLink,
  PlaybackUrl,
} from '@repo/backend/uploads-contract';
import { ApiAppTokens } from './app-tokens';
import {
  UPLOADS_API_URL,
  UPLOADS_TIMEOUT_MS,
  UPLOADS_UPLOAD_TIMEOUT_MS,
} from './storage.constants';

/** What is wrong with what the user sent. Anything else is a failure of the service. */
const PASSED_ON = [
  ErrorCode.UNSUPPORTED_FILE_TYPE,
  ErrorCode.FILE_NOT_FOUND,
  ErrorCode.FILE_ALREADY_USED,
];

/** The upload service. */
@Injectable()
export class UploadsAdapter {
  private readonly logger = new Logger(UploadsAdapter.name);
  private readonly baseUrl: string;

  constructor(private readonly tokens: ApiAppTokens) {
    if (!UPLOADS_API_URL) {
      throw new Error(
        'Missing required environment variables: UPLOADS_API_URL',
      );
    }
    this.baseUrl = `${UPLOADS_API_URL.replace(/\/$/, '')}/internal/files`;
  }

  /** `id` is the id the file gets. */
  async uploadImage(
    id: string,
    { buffer, originalname }: FileToUpload,
  ): Promise<FileLink> {
    const body = new FormData();
    body.set('id', id);
    body.set('name', originalname);
    body.set('file', new Blob([new Uint8Array(buffer)]), 'image');
    const response = await this.send('/images', body, {
      timeout: UPLOADS_UPLOAD_TIMEOUT_MS,
    });
    return (await response.json()) as FileLink;
  }

  async claim(request: ClaimRequest): Promise<ClaimedFile[]> {
    const response = await this.send('/claim', request);
    return (await response.json()) as ClaimedFile[];
  }

  async unclaim(ids: string[], userId: string, at: Date): Promise<void> {
    await this.send('/unclaim', { ids, user_id: userId, at });
  }

  async link(ids: string[], at: Date): Promise<void> {
    await this.send('/link', { ids, at });
  }

  async release(ids: string[], at: Date): Promise<void> {
    await this.send('/release', { ids, at });
  }

  async signPlaybackUrl(id: string): Promise<PlaybackUrl> {
    const response = await this.send(
      `/${encodeURIComponent(id)}/playback-url`,
      {},
    );
    const { url, expires_at } = (await response.json()) as {
      url: string;
      expires_at: string;
    };
    return { url, expires_at: new Date(expires_at) };
  }

  private async send(
    path: string,
    body: FormData | object,
    { timeout = UPLOADS_TIMEOUT_MS }: { timeout?: number } = {},
  ): Promise<Response> {
    const isForm = body instanceof FormData;
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.tokens.signFor('uploads')}`,
          ...(isForm ? {} : { 'Content-Type': 'application/json' }),
        },
        body: isForm ? body : JSON.stringify(body),
        signal: AbortSignal.timeout(timeout),
      });
    } catch (error) {
      throw this.unavailable(path, String(error));
    }
    if (response.ok) return response;

    const error = await errorOf(response);
    const passedOn = PASSED_ON.find((code) => code === error);
    if (passedOn) throw new AppException(passedOn);
    throw this.unavailable(path, `${response.status} ${error ?? ''}`);
  }

  private unavailable(path: string, reason: string): AppException {
    this.logger.error(`The upload service failed on ${path}: ${reason}`);
    return new AppException(ErrorCode.UPLOAD_SERVICE_UNAVAILABLE);
  }
}

async function errorOf(response: Response): Promise<string | undefined> {
  try {
    return ((await response.json()) as { error?: string }).error;
  } catch {
    return undefined;
  }
}
