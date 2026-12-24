import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform } from 'class-transformer';
import type { FileMetadata } from '../../../../generated/prisma/client';

export class CompletedUploadResponseDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'lesson-1.mp4' })
  @Expose()
  name: string;

  @ApiProperty({ description: 'Size in bytes.', example: 73400320 })
  @Expose()
  @Transform(({ obj }: { obj: FileMetadata }) => Number(obj.size))
  size: number;
}
