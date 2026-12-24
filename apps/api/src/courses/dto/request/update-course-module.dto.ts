import { ApiPropertyOptional } from '@nestjs/swagger';
import { blankToNull, toCleanText, trim } from '@repo/backend/transforms';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
  DESCRIPTION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from '../../constants/courses.constants';

export class UpdateCourseModuleDto {
  @ApiPropertyOptional({ maxLength: TITLE_MAX_LENGTH })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(toCleanText)
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(TITLE_MAX_LENGTH)
  title?: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: DESCRIPTION_MAX_LENGTH,
    description: 'Blank or `null` clears it.',
  })
  @IsOptional()
  @Transform(toCleanText)
  @Transform(trim)
  @Transform(blankToNull)
  @IsString()
  @MaxLength(DESCRIPTION_MAX_LENGTH)
  description?: string | null;
}
