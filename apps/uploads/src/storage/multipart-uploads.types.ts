import type { FileMetadata, Prisma } from '../../generated/prisma/client';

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

export type PartUrl = { part_number: number; url: string };
