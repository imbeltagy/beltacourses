import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform } from 'class-transformer';
import { FileStatus } from '../../../../generated/prisma/client';
import type { FileWithUpload } from '../../multipart-uploads.types';
import { CompletedUploadResponseDto } from './completed-upload.dto';

export class UploadResponseDto extends CompletedUploadResponseDto {
  @ApiProperty({ enum: FileStatus, enumName: 'FileStatus' })
  @Expose()
  status: FileStatus;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 8388608,
    description: '`null` when the file is ready.',
  })
  @Expose()
  @Transform(
    ({ obj }: { obj: FileWithUpload }) =>
      obj.multipart_upload?.part_size ?? null,
  )
  part_size: number | null;

  @ApiProperty({
    type: [Number],
    example: [1, 2, 5],
    description: 'The parts that arrived. Empty when the file is ready.',
  })
  @Expose()
  @Transform(({ obj }: { obj: FileWithUpload }) =>
    (obj.multipart_upload?.parts ?? []).map(({ part_number }) => part_number),
  )
  uploaded_parts: number[];
}
