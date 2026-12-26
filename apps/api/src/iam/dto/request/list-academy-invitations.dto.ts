import { Transform } from 'class-transformer';
import { toCleanText } from '@repo/backend/transforms';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@repo/backend/pagination';
import { IsIn, IsOptional, IsString } from 'class-validator';
import {
  INVITABLE_ROLES,
  type InvitableRole,
} from '../../constants/academies.constants';
import { InvitationStatus } from '../../types/academies.types';

export class ListAcademyInvitationsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Matches the email, case-insensitive.' })
  @IsOptional()
  @Transform(toCleanText)
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: INVITABLE_ROLES })
  @IsOptional()
  @IsIn(INVITABLE_ROLES)
  role?: InvitableRole;

  @ApiPropertyOptional({
    enum: InvitationStatus,
    description: 'All of them when left out.',
  })
  @IsOptional()
  @IsIn(Object.values(InvitationStatus))
  status?: InvitationStatus;
}
