import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { blankToUndefined, toCleanText, trim } from '@repo/backend/transforms';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import {
  COURSE_DESCRIPTION_MAX_LENGTH,
  INTRODUCTION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from '../../constants/courses.constants';

export class CreateCourseDto {
  @ApiProperty({ maxLength: TITLE_MAX_LENGTH, example: 'Algebra from zero' })
  @Transform(toCleanText)
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(TITLE_MAX_LENGTH)
  title: string;

  @ApiProperty({ maxLength: COURSE_DESCRIPTION_MAX_LENGTH })
  @Transform(toCleanText)
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(COURSE_DESCRIPTION_MAX_LENGTH)
  description: string;

  @ApiProperty({
    format: 'uuid',
    description: 'An image the caller uploaded with `POST /storage`.',
  })
  @IsUUID()
  thumbnail_id: string;

  @ApiPropertyOptional({
    maxLength: INTRODUCTION_MAX_LENGTH,
    description:
      'Markdown. Its images must be uploaded with `POST /storage` by the caller.',
  })
  @IsOptional()
  @Transform(toCleanText)
  @Transform(blankToUndefined)
  @IsString()
  @MaxLength(INTRODUCTION_MAX_LENGTH)
  introduction?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'A video the caller uploaded with `POST /storage/videos`.',
  })
  @IsOptional()
  @IsUUID()
  intro_video_id?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: "The course is the caller's own when left out.",
  })
  @IsOptional()
  @IsUUID()
  academy_id?: string;
}
