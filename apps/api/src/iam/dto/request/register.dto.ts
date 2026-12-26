import { Transform } from 'class-transformer';
import { toCleanText } from '@repo/backend/transforms';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '../../prisma/generated/client';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  REGISTERABLE_ROLES,
} from '../../constants/auth.constants';

export class RegisterDto {
  @ApiProperty({ example: 'student@beltacourses.com' })
  @IsEmail()
  email: string;

  @ApiProperty({
    minLength: PASSWORD_MIN_LENGTH,
    maxLength: PASSWORD_MAX_LENGTH,
    example: 'a1234567',
  })
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH)
  @MaxLength(PASSWORD_MAX_LENGTH)
  password: string;

  @ApiProperty({ minLength: 2, maxLength: 100, example: 'Jane Doe' })
  @Transform(toCleanText)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiProperty({ enum: REGISTERABLE_ROLES })
  @IsIn(REGISTERABLE_ROLES)
  role: Role;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Optional avatar image file.',
  })
  @IsOptional()
  @IsString()
  avatar?: Express.Multer.File;
}
