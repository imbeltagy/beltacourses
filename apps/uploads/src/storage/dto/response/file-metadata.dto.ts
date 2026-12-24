import { ApiProperty } from '@nestjs/swagger';
import {
  FileVisibility,
  type FileMetadata,
} from '../../../../generated/prisma/client';
import { Expose, Transform } from 'class-transformer';

export class FileMetadataResponseDto implements Omit<
  FileMetadata,
  | 'size'
  | 'status'
  | 'uploaded_by'
  | 'claimed_by'
  | 'claimed_for'
  | 'linked_at'
  | 'purge_claimed_at'
> {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({
    nullable: true,
    type: String,
    format: 'uri',
    description: '`null` for a private file.',
  })
  @Expose()
  url: string | null;

  @ApiProperty({ enum: FileVisibility, enumName: 'FileVisibility' })
  @Expose()
  visibility: FileVisibility;

  @ApiProperty({
    description: 'S3 object key.',
    example: 'public/2026/08/3f6c2b1e-....png',
  })
  @Expose()
  key: string;

  @ApiProperty({
    description: 'metadata of the uploaded file',
    example: 'cover.png',
  })
  @Expose()
  name: string;

  @ApiProperty({ description: 'Size in bytes.', example: 184320 })
  @Expose()
  @Transform(({ obj }: { obj: FileMetadata }) => Number(obj.size))
  size: number;

  @ApiProperty({
    description: 'Read from the content of the file.',
    example: 'image/png',
  })
  @Expose()
  mime_type: string;

  @ApiProperty({
    description: 'Bucket holding the object.',
    example: 'my-bucket',
  })
  @Expose()
  bucket: string;

  @ApiProperty({
    format: 'date-time',
  })
  @Expose()
  created_at: Date;

  @ApiProperty({
    description:
      'Soft-delete timestamp. Always null here — deleted files return 404.',
    nullable: true,
    type: String,
    format: 'date-time',
    example: null,
  })
  @Expose()
  deleted_at: Date | null;
}
