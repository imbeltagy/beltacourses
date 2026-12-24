import { ApiPropertyOptional } from '@nestjs/swagger';
import { blankToNull, toCleanText, trim } from '@repo/backend/transforms';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
  COURSE_DESCRIPTION_MAX_LENGTH,
  INTRODUCTION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from '../../constants/courses.constants';

export class UpdateCourseDto {
  @ApiPropertyOptional({ maxLength: TITLE_MAX_LENGTH })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(toCleanText)
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(TITLE_MAX_LENGTH)
  title?: string;

  @ApiPropertyOptional({ maxLength: COURSE_DESCRIPTION_MAX_LENGTH })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(toCleanText)
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(COURSE_DESCRIPTION_MAX_LENGTH)
  description?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'The current image, or a new one the caller uploaded.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsUUID()
  thumbnail_id?: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: INTRODUCTION_MAX_LENGTH,
    description:
      'Markdown. Blank or `null` clears it. An image that is no longer in it is removed.',
  })
  @IsOptional()
  @Transform(toCleanText)
  @Transform(blankToNull)
  @IsString()
  @MaxLength(INTRODUCTION_MAX_LENGTH)
  introduction?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    format: 'uuid',
    description:
      'The current video, or a new one the caller uploaded. `null` removes it.',
  })
  @IsOptional()
  @IsUUID()
  intro_video_id?: string | null;
}
