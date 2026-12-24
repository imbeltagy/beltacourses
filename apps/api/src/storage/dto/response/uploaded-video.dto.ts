import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class UploadedVideoResponseDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'lesson-1.mp4' })
  @Expose()
  name: string;

  @ApiProperty({ description: 'Size in bytes.', example: 73400320 })
  @Expose()
  size: number;
}
