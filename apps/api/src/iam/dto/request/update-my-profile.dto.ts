import { ApiPropertyOptional } from '@nestjs/swagger';
import { Gender } from '../../prisma/generated/client';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { REGISTERABLE_ROLES } from '../../constants/auth.constants';
import { blankToNull, toCleanText } from '@repo/backend/transforms';

/**
 * Forms can't send JSON `null`, so a nullable field is cleared by sending it blank.
 */
export class UpdateMyProfileDto {
  @ApiPropertyOptional({ minLength: 2, maxLength: 100 })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(toCleanText)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({
    enum: REGISTERABLE_ROLES,
    description: 'Only for an academy moderator, once.',
  })
  @IsOptional()
  @IsIn(REGISTERABLE_ROLES)
  role?: (typeof REGISTERABLE_ROLES)[number];

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description:
      'A new avatar: an image you uploaded to the upload service, not used yet. `null` removes it.',
  })
  @IsOptional()
  @IsUUID()
  avatar_id?: string | null;

  @ApiPropertyOptional({ maxLength: 1000, nullable: true })
  @IsOptional()
  @Transform(blankToNull)
  @Transform(toCleanText)
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(1000)
  bio?: string | null;

  @ApiPropertyOptional({ enum: Gender, nullable: true })
  @IsOptional()
  @Transform(blankToNull)
  @ValidateIf((_, value) => value !== null)
  @IsIn(Object.values(Gender))
  gender?: Gender | null;

  @ApiPropertyOptional({
    example: '1995-06-20',
    format: 'date',
    nullable: true,
  })
  @IsOptional()
  @Transform(blankToNull)
  @ValidateIf((_, value) => value !== null)
  @IsDateString()
  date_of_birth?: string | null;
}
