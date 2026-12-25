import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class StartedUploadResponseDto {
  @ApiProperty({ format: 'uuid', description: 'The id of the file.' })
  @Expose()
  id: string;

  @ApiProperty({
    description:
      'Size of every part in bytes, except the last one, which is what is left.',
    example: 8388608,
  })
  @Expose()
  part_size: number;
}
