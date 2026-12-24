import { ApiProperty } from '@nestjs/swagger';
import type { ClaimedFile } from '@repo/backend/uploads-contract';
import { Expose } from 'class-transformer';

export class ClaimedFileResponseDto implements ClaimedFile {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ nullable: true, type: String, format: 'uri' })
  @Expose()
  url: string | null;

  @ApiProperty({
    description: 'False when an earlier try had claimed the file.',
  })
  @Expose()
  fresh: boolean;
}
