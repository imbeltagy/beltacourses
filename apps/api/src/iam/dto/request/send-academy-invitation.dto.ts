import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AcademyRole } from '../../prisma/generated/client';
import { Transform, type TransformFnParams } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsInt,
  Max,
  Min,
  ValidateBy,
  ValidateIf,
  type ValidationArguments,
} from 'class-validator';
import { normalizeEmail } from '../../utils/email.util';
import {
  INVITABLE_ROLES,
  PROFIT_SHARE_MAX,
  PROFIT_SHARE_MIN,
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

  @ApiPropertyOptional({
    type: 'integer',
    minimum: PROFIT_SHARE_MIN,
    maximum: PROFIT_SHARE_MAX,
    description:
      'Only for a teacher: their percent of a sale, shown to them and set when they join.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(PROFIT_SHARE_MIN)
  @Max(PROFIT_SHARE_MAX)
  @ValidateBy({
    name: 'onlyForATeacher',
    validator: {
      validate: (_, args?: ValidationArguments) =>
        (args?.object as SendAcademyInvitationDto).role === AcademyRole.teacher,
      defaultMessage: () => 'profit_share is only for a teacher',
    },
  })
  profit_share?: number;
}
