import { Injectable } from '@nestjs/common';
import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
  UploadPartCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  S3_ACCESS_KEY_ID,
  S3_BUCKET,
  S3_REGION,
  S3_SECRET_ACCESS_KEY,
} from './s3.constants';

type ObjectToUpload = {
  key: string;
  body: Buffer;
  size: number;
  contentType: string;
};

export type MultipartUploadRef = { key: string; uploadId: string };

export type S3Part = { part_number: number; etag: string };

@Injectable()
export class S3Adapter {
  private readonly region: string;
  private readonly bucket: string;
  private readonly accessKeyId: string;
  private readonly secretAccessKey: string;
  private readonly client: S3Client;

  constructor() {
    const missing = [
      ['S3_REGION', S3_REGION],
      ['S3_BUCKET', S3_BUCKET],
      ['S3_ACCESS_KEY_ID', S3_ACCESS_KEY_ID],
      ['S3_SECRET_ACCESS_KEY', S3_SECRET_ACCESS_KEY],
    ]
      .filter(([, value]) => !value)
      .map(([name]) => name);

    if (
      missing.length > 0 ||
      !S3_REGION ||
      !S3_BUCKET ||
      !S3_ACCESS_KEY_ID ||
      !S3_SECRET_ACCESS_KEY
    ) {
      throw new Error(
        `S3Adapter: missing required environment variables: ${missing.join(', ')}`,
      );
    }

    this.region = S3_REGION;
    this.bucket = S3_BUCKET;
    this.accessKeyId = S3_ACCESS_KEY_ID;
    this.secretAccessKey = S3_SECRET_ACCESS_KEY;

    this.client = new S3Client({
      region: this.region,
      // The default puts a checksum of an empty body in the signed URL of a part.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      credentials: {
        accessKeyId: this.accessKeyId,
        secretAccessKey: this.secretAccessKey,
      },
    });
  }

  /** Bucket this adapter writes to — the service stores it on the metadata row. */
  getBucket(): string {
    return this.bucket;
  }

  /** Region-scoped public URL for an object key. */
  getUrl(key: string): string {
    return `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;
  }

  async upload({
    key,
    body,
    size,
    contentType,
  }: ObjectToUpload): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentLength: size,
        ContentType: contentType,
      }),
    );
  }

  /** Anyone who holds the URL can read the object until it expires: never log it. */
  signUrl(key: string, ttlSeconds: number): Promise<string> {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn: ttlSeconds },
    );
  }

  /** Idempotent: S3 does not error when the key is already gone. */
  async delete(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }

  async startMultipartUpload(
    key: string,
    contentType: string,
  ): Promise<string> {
    const { UploadId } = await this.client.send(
      new CreateMultipartUploadCommand({
        Bucket: this.bucket,
        Key: key,
        ContentType: contentType,
      }),
    );
    if (!UploadId) throw new Error('S3 started an upload without an id');
    return UploadId;
  }

  /** The size is part of the signature, so nothing larger can be sent. */
  signPartUrl(
    { key, uploadId }: MultipartUploadRef,
    { part_number, size }: { part_number: number; size: number },
    ttlSeconds: number,
  ): Promise<string> {
    return getSignedUrl(
      this.client,
      new UploadPartCommand({
        Bucket: this.bucket,
        Key: key,
        UploadId: uploadId,
        PartNumber: part_number,
        ContentLength: size,
      }),
      {
        expiresIn: ttlSeconds,
        signableHeaders: new Set(['host', 'content-length']),
      },
    );
  }

  /** `gone`: S3 does not know the upload, so it was completed or aborted before. */
  async completeMultipartUpload(
    { key, uploadId }: MultipartUploadRef,
    parts: S3Part[],
  ): Promise<'completed' | 'gone' | 'invalid_parts'> {
    try {
      await this.client.send(
        new CompleteMultipartUploadCommand({
          Bucket: this.bucket,
          Key: key,
          UploadId: uploadId,
          MultipartUpload: {
            Parts: parts.map(({ part_number, etag }) => ({
              PartNumber: part_number,
              ETag: etag,
            })),
          },
        }),
      );
      return 'completed';
    } catch (error) {
      if (isS3Error(error, 'NoSuchUpload')) return 'gone';
      if (isS3Error(error, 'InvalidPart', 'EntityTooSmall')) {
        return 'invalid_parts';
      }
      throw error;
    }
  }

  /** Idempotent: an upload that S3 does not know is fine. */
  async abortMultipartUpload({
    key,
    uploadId,
  }: MultipartUploadRef): Promise<void> {
    try {
      await this.client.send(
        new AbortMultipartUploadCommand({
          Bucket: this.bucket,
          Key: key,
          UploadId: uploadId,
        }),
      );
    } catch (error) {
      if (!isS3Error(error, 'NoSuchUpload')) throw error;
    }
  }

  /** The size of an object and its first bytes, or `null` when there is no such object. */
  async inspect(
    key: string,
    bytes: number,
  ): Promise<{ size: number; head: Buffer } | null> {
    try {
      const { Body, ContentRange } = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Range: `bytes=0-${bytes - 1}`,
        }),
      );
      return {
        // `bytes 0-11/73400320`
        size: Number(ContentRange?.split('/')[1]),
        head: Buffer.from((await Body?.transformToByteArray()) ?? []),
      };
    } catch (error) {
      if (isS3Error(error, 'NoSuchKey')) return null;
      throw error;
    }
  }
}

function isS3Error(error: unknown, ...names: string[]): boolean {
  return error instanceof Error && names.includes(error.name);
}
