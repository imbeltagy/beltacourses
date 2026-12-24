import { ApiProperty } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import { IsEmail, IsIn } from 'class-validator';
import { normalizeEmail } from '../../../iam/utils/email.util';
import {
  INVITABLE_ROLES,
  type InvitableRole,
} from '../../constants/academies.constants';

export class SendAcademyInvitationDto {
  @ApiProperty({
    example: 'teacher@beltacourses.com',
    description: 'Trimmed and stored in lowercase.',
  })
  @Transform(({ value }: TransformFnParams): unknown =>
    typeof value === 'string' ? normalizeEmail(value) : value,
  )
  @IsEmail()
  email: string;

  @ApiProperty({ enum: INVITABLE_ROLES })
  @IsIn(INVITABLE_ROLES)
  role: InvitableRole;
}
