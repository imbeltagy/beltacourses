import { ApiPropertyOptional } from '@nestjs/swagger';
import { blankToNull, toCleanText } from '@repo/backend/transforms';
import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  ACADEMY_DESCRIPTION_MAX_LENGTH,
  ACADEMY_NAME_MAX_LENGTH,
  ACADEMY_NAME_MIN_LENGTH,
} from '../../constants/academies.constants';

/**
 * Forms can't send JSON `null`, so the description is cleared by sending it blank.
 */
export class UpdateAcademyDto {
  @ApiPropertyOptional({
    minLength: ACADEMY_NAME_MIN_LENGTH,
    maxLength: ACADEMY_NAME_MAX_LENGTH,
  })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(toCleanText)
  @IsString()
  @MinLength(ACADEMY_NAME_MIN_LENGTH)
  @MaxLength(ACADEMY_NAME_MAX_LENGTH)
  name?: string;

  @ApiPropertyOptional({
    maxLength: ACADEMY_DESCRIPTION_MAX_LENGTH,
    nullable: true,
    description: 'Blank clears it.',
  })
  @IsOptional()
  @Transform(blankToNull)
  @Transform(toCleanText)
  @IsString()
  @MaxLength(ACADEMY_DESCRIPTION_MAX_LENGTH)
  description?: string | null;

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description:
      'A new logo: an image you uploaded to the upload service, not used yet. `null` removes it.',
  })
  @IsOptional()
  @IsUUID()
  logo_id?: string | null;
}
