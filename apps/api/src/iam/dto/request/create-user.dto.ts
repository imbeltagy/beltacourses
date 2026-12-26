import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Gender, Role } from '../../prisma/generated/client';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { ASSIGNABLE_ROLES } from '../../constants/auth.constants';
import { blankToUndefined, toCleanText } from '@repo/backend/transforms';

export class CreateUserDto {
  @ApiProperty({ example: 'student@beltacourses.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ minLength: 2, maxLength: 100, example: 'Jane Doe' })
  @Transform(toCleanText)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'A new avatar: an image you uploaded to the upload service, not used yet.',
  })
  @IsOptional()
  @IsUUID()
  avatar_id?: string;

  @ApiPropertyOptional({ enum: ASSIGNABLE_ROLES, default: Role.student })
  @ValidateIf((_, value) => value !== undefined)
  @IsIn(ASSIGNABLE_ROLES)
  role: Role = Role.student;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @Transform(blankToUndefined)
  @Transform(toCleanText)
  @IsString()
  @MaxLength(1000)
  bio?: string;

  @ApiPropertyOptional({ enum: Gender })
  @IsOptional()
  @Transform(blankToUndefined)
  @IsIn(Object.values(Gender))
  gender?: Gender;

  @ApiPropertyOptional({ example: '1995-06-20', format: 'date' })
  @IsOptional()
  @Transform(blankToUndefined)
  @IsDateString()
  date_of_birth?: string;
}
