import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import type { Progress } from '../../utils/progress.util';
import { NextLectureDto } from './owned-course.dto';

export class CourseProgressResponseDto implements Progress {
  @ApiProperty({ type: 'integer', minimum: 0, maximum: 100 })
  @Expose()
  percent: number;

  @ApiProperty({ type: [String] })
  @Expose()
  completed_lecture_ids: string[];

  @ApiProperty({
    type: [String],
    description: 'The lectures the caller may open.',
  })
  @Expose()
  unlocked_lecture_ids: string[];

  @ApiProperty({ nullable: true, type: () => NextLectureDto })
  @Expose()
  @Type(() => NextLectureDto)
  next_lecture: NextLectureDto | null;
}
