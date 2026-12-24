import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import type { CourseViewer } from '../../types/learning.types';

export class CourseViewerResponseDto implements CourseViewer {
  @ApiProperty()
  @Expose()
  saved: boolean;

  @ApiProperty()
  @Expose()
  owned: boolean;

  @ApiProperty({
    description: 'Owned, written by the caller, or of an academy they run.',
  })
  @Expose()
  can_watch: boolean;
}
