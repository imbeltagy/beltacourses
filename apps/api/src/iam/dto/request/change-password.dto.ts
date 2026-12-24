import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '../../constants/auth.constants';

export class ChangePasswordDto {
  @ApiProperty({ example: 'a1234567' })
  @IsString()
  @IsNotEmpty()
  old_password: string;

  @ApiProperty({
    minLength: PASSWORD_MIN_LENGTH,
    maxLength: PASSWORD_MAX_LENGTH,
    example: 'a1234567',
    description: 'Must differ from the current password.',
  })
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH)
  @MaxLength(PASSWORD_MAX_LENGTH)
  new_password: string;

  @ApiProperty({
    description: 'End every other session of the user after success.',
  })
  @IsBoolean()
  logout_other_sessions: boolean;
}
