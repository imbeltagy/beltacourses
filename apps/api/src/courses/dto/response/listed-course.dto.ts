import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import {
  PERMISSIONS,
  type Permission,
} from '../../../iam/constants/permissions.constants';
import { CourseResponseDto } from './course.dto';

export class ListedCourseResponseDto extends CourseResponseDto {
  @ApiProperty({ type: 'integer' })
  @Expose()
  lecture_count: number;

  @ApiProperty({
    isArray: true,
    type: String,
    example: [PERMISSIONS.COURSES_READ, PERMISSIONS.COURSES_PUBLISH],
    description: 'What the caller may do with this course.',
  })
  @Expose()
  permissions: Permission[];
}
