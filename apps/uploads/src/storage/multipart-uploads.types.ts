import type { FileMetadata, Prisma } from '../../generated/prisma/client';
import type { MultipartUploadRef } from './s3.adapter';

export const UPLOAD_INCLUDE = {
  multipart_upload: { include: { parts: { orderBy: { part_number: 'asc' } } } },
} satisfies Prisma.FileMetadataInclude;

export type FileWithUpload = Prisma.FileMetadataGetPayload<{
  include: typeof UPLOAD_INCLUDE;
}>;

/** A file on its way to S3. */
export type OpenUpload = FileMetadata & {
  multipart_upload: NonNullable<FileWithUpload['multipart_upload']>;
};

/** What is needed to remove an upload from S3 and the database. */
export type UploadToRemove = MultipartUploadRef & { id: string };

export type PartUrl = { part_number: number; url: string };
