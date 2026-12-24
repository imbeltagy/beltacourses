import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import type { PlaybackUrl } from '../../../storage/storage.types';

export class PlaybackUrlResponseDto implements PlaybackUrl {
  @ApiProperty({
    format: 'uri',
    description: 'Plays the video without signing in, until it expires.',
  })
  @Expose()
  url: string;

  @ApiProperty({ format: 'date-time' })
  @Expose()
  expires_at: Date;
}
