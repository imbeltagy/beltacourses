import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform, Type } from 'class-transformer';
import {
  PERMISSIONS,
  type Permission,
} from '../../../iam/constants/permissions.constants';
import type { CourseWithOutline } from '../../types/courses.types';
import { PublishRequirement } from '../../utils/publish-requirements.util';
import { CourseModuleResponseDto } from './course-module.dto';
import { CourseResponseDto } from './course.dto';

type OutlineLecture = CourseWithOutline['modules'][number]['lectures'][number];

class LectureOutlineDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'Linear equations' })
  @Expose()
  title: string;

  @ApiProperty({ nullable: true, type: String })
  @Expose()
  description: string | null;

  @ApiProperty()
  @Expose()
  is_demo: boolean;

  @ApiProperty()
  @Expose()
  @Transform(({ obj }: { obj: OutlineLecture }) => obj.video_id !== null)
  has_video: boolean;
}

class ModuleOutlineDto extends CourseModuleResponseDto {
  @ApiProperty({ type: [LectureOutlineDto], description: 'In order.' })
  @Expose()
  @Type(() => LectureOutlineDto)
  lectures: LectureOutlineDto[];
}

export class CourseDetailsResponseDto extends CourseResponseDto {
  @ApiProperty({ nullable: true, type: String, description: 'Markdown.' })
  @Expose()
  introduction: string | null;

  @ApiProperty({ nullable: true, type: String, format: 'uuid' })
  @Expose()
  intro_video_id: string | null;

  @ApiProperty({
    nullable: true,
    type: String,
    format: 'date-time',
    description: 'The last time it was published. `null` for a draft.',
  })
  @Expose()
  published_at: Date | null;

  @ApiProperty({ nullable: true, type: String, format: 'date-time' })
  @Expose()
  closed_at: Date | null;

  @ApiProperty({ type: [ModuleOutlineDto], description: 'In order.' })
  @Expose()
  @Type(() => ModuleOutlineDto)
  modules: ModuleOutlineDto[];

  @ApiProperty({
    isArray: true,
    type: String,
    example: [PERMISSIONS.COURSES_READ, PERMISSIONS.COURSES_UPDATE],
    description: 'What the caller may do with this course.',
  })
  @Expose()
  permissions: Permission[];

  @ApiProperty({
    isArray: true,
    enum: PublishRequirement,
    description:
      'What a draft still needs to be published. `[]` for any other status.',
  })
  @Expose()
  missing_to_publish: PublishRequirement[];

  @ApiProperty({
    type: [String],
    description: 'Lectures of a draft with neither content nor a video.',
  })
  @Expose()
  empty_lecture_ids: string[];
}
