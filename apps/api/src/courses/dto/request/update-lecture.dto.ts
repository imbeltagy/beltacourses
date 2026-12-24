import { ApiPropertyOptional } from '@nestjs/swagger';
import { toCleanText } from '@repo/backend/transforms';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { LECTURE_CONTENT_MAX_LENGTH } from '../../constants/courses.constants';
import { UpdateCourseModuleDto } from './update-course-module.dto';

export class UpdateLectureDto extends UpdateCourseModuleDto {
  @ApiPropertyOptional({
    maxLength: LECTURE_CONTENT_MAX_LENGTH,
    description:
      'Markdown. An image that is no longer in it is removed. Blank clears it.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(toCleanText)
  @IsString()
  @MaxLength(LECTURE_CONTENT_MAX_LENGTH)
  content?: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    format: 'uuid',
    description:
      'The current video, or a new one the caller uploaded. `null` removes it.',
  })
  @IsOptional()
  @IsUUID()
  video_id?: string | null;

  @ApiPropertyOptional()
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  is_demo?: boolean;
}
