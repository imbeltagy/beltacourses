import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import type { PlatformFees } from '../../modules/platform-fees/platform-fees.service';

export class PlatformFeesResponseDto implements PlatformFees {
  @ApiProperty({
    type: 'integer',
    example: 20,
    description: "Percent of a sale of a teacher's own course.",
  })
  @Expose()
  teacher: number;

  @ApiProperty({
    type: 'integer',
    example: 20,
    description: 'Percent of a sale of an academy course.',
  })
  @Expose()
  academy: number;
}
