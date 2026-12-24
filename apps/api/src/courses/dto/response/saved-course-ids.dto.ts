import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class SavedCourseIdsResponseDto {
  @ApiProperty({ type: [String], format: 'uuid' })
  @Expose()
  course_ids: string[];
}
