import { ApiProperty, ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { blankToUndefined, toCleanText } from '@repo/backend/transforms';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import {
  ACADEMY_DESCRIPTION_MAX_LENGTH,
  ACADEMY_NAME_MAX_LENGTH,
  ACADEMY_NAME_MIN_LENGTH,
} from '../../../academies/constants/academies.constants';
import { RegisterDto } from './register.dto';

export class RegisterAcademyDto extends OmitType(RegisterDto, [
  'role',
] as const) {
  @ApiProperty({
    minLength: ACADEMY_NAME_MIN_LENGTH,
    maxLength: ACADEMY_NAME_MAX_LENGTH,
    example: 'Belta Academy',
  })
  @Transform(toCleanText)
  @IsString()
  @MinLength(ACADEMY_NAME_MIN_LENGTH)
  @MaxLength(ACADEMY_NAME_MAX_LENGTH)
  academy_name: string;

  @ApiPropertyOptional({ maxLength: ACADEMY_DESCRIPTION_MAX_LENGTH })
  @IsOptional()
  @Transform(blankToUndefined)
  @Transform(toCleanText)
  @IsString()
  @MaxLength(ACADEMY_DESCRIPTION_MAX_LENGTH)
  academy_description?: string;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Optional logo image file of the academy.',
  })
  @IsOptional()
  @IsString()
  academy_logo?: Express.Multer.File;
}
