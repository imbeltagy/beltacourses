import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { blankToUndefined, toCleanText } from '@repo/backend/transforms';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import {
  ACADEMY_DESCRIPTION_MAX_LENGTH,
  ACADEMY_NAME_MAX_LENGTH,
  ACADEMY_NAME_MIN_LENGTH,
} from '../../constants/academies.constants';

export class CreateAcademyDto {
  @ApiProperty({
    minLength: ACADEMY_NAME_MIN_LENGTH,
    maxLength: ACADEMY_NAME_MAX_LENGTH,
    example: 'Belta Academy',
  })
  @Transform(toCleanText)
  @IsString()
  @MinLength(ACADEMY_NAME_MIN_LENGTH)
  @MaxLength(ACADEMY_NAME_MAX_LENGTH)
  name: string;

  @ApiPropertyOptional({ maxLength: ACADEMY_DESCRIPTION_MAX_LENGTH })
  @IsOptional()
  @Transform(blankToUndefined)
  @Transform(toCleanText)
  @IsString()
  @MaxLength(ACADEMY_DESCRIPTION_MAX_LENGTH)
  description?: string;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Optional logo image file.',
  })
  @IsOptional()
  @IsString()
  logo?: Express.Multer.File;
}
