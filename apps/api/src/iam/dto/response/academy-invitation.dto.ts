import { ApiProperty } from '@nestjs/swagger';
import type { AcademyInvitation } from '../../prisma/generated/client';
import { Expose, Transform } from 'class-transformer';
import {
  INVITABLE_ROLES,
  type InvitableRole,
} from '../../constants/academies.constants';
import { InvitationStatus } from '../../types/academies.types';
import { invitationStatusOf } from '../../utils/invitation-status.util';

export class AcademyInvitationResponseDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'teacher@beltacourses.com' })
  @Expose()
  email: string;

  @ApiProperty({ enum: INVITABLE_ROLES })
  @Expose()
  role: InvitableRole;

  @ApiProperty({ nullable: true, type: 'integer' })
  @Expose()
  profit_share: number | null;

  @ApiProperty({
    enum: InvitationStatus,
    description: '`expired` is a pending invitation past its `expires_at`.',
  })
  @Expose()
  @Transform(({ obj }: { obj: AcademyInvitation }) => invitationStatusOf(obj))
  status: InvitationStatus;

  @ApiProperty({ format: 'date-time' })
  @Expose()
  expires_at: Date;

  @ApiProperty({ format: 'date-time' })
  @Expose()
  created_at: Date;
}
