import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { blankToUndefined, toCleanText, trim } from '@repo/backend/transforms';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import {
  DESCRIPTION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from '../../constants/courses.constants';

export class CreateCourseModuleDto {
  @ApiProperty({ maxLength: TITLE_MAX_LENGTH, example: 'Equations' })
  @Transform(toCleanText)
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(TITLE_MAX_LENGTH)
  title: string;

  @ApiPropertyOptional({ maxLength: DESCRIPTION_MAX_LENGTH })
  @IsOptional()
  @Transform(toCleanText)
  @Transform(trim)
  @Transform(blankToUndefined)
  @IsString()
  @MaxLength(DESCRIPTION_MAX_LENGTH)
  description?: string;
}
