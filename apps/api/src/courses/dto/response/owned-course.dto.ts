import { ApiProperty } from '@nestjs/swagger';
import { CourseStatus } from '../../prisma/generated/client';
import { Expose, Type } from 'class-transformer';
import { CatalogueCourseResponseDto } from './catalogue-course.dto';

export class NextLectureDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  title: string;
}

export class OwnedCourseResponseDto extends CatalogueCourseResponseDto {
  @ApiProperty({ enum: CourseStatus, enumName: 'CourseStatus' })
  @Expose()
  status: CourseStatus;

  @ApiProperty({ type: 'integer', minimum: 0, maximum: 100 })
  @Expose()
  progress_percent: number;

  @ApiProperty({
    nullable: true,
    type: () => NextLectureDto,
    description: '`null` when every lecture is completed.',
  })
  @Expose()
  @Type(() => NextLectureDto)
  next_lecture: NextLectureDto | null;
}
