import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class PartUrlResponseDto {
  @ApiProperty({ example: 1 })
  @Expose()
  part_number: number;

  @ApiProperty({
    format: 'uri',
    description:
      'Takes one `PUT` with exactly the bytes of the part, for one hour.',
  })
  @Expose()
  url: string;
}
