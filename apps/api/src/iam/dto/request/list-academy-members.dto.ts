import { Transform } from 'class-transformer';
import { toCleanText } from '@repo/backend/transforms';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@repo/backend/pagination';
import { AcademyRole } from '../../prisma/generated/client';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { MemberStatus } from '../../types/academies.types';

export class ListAcademyMembersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Matches name or email, case-insensitive.',
  })
  @IsOptional()
  @Transform(toCleanText)
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: AcademyRole })
  @IsOptional()
  @IsIn(Object.values(AcademyRole))
  role?: AcademyRole;

  @ApiPropertyOptional({
    enum: MemberStatus,
    description: 'Both when left out.',
  })
  @IsOptional()
  @IsIn(Object.values(MemberStatus))
  status?: MemberStatus;
}
