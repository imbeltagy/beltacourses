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
import { CreateCourseModuleDto } from './create-course-module.dto';

export class CreateLectureDto extends CreateCourseModuleDto {
  @ApiPropertyOptional({
    maxLength: LECTURE_CONTENT_MAX_LENGTH,
    description:
      'Markdown. Its images must be uploaded with `POST /storage` by the caller.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(toCleanText)
  @IsString()
  @MaxLength(LECTURE_CONTENT_MAX_LENGTH)
  content?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'A video the caller uploaded with `POST /storage/videos`.',
  })
  @IsOptional()
  @IsUUID()
  video_id?: string;

  @ApiPropertyOptional({ default: false })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  is_demo?: boolean;
}
