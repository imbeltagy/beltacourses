import { Transform } from 'class-transformer';
import { toCleanText } from '@repo/backend/transforms';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@repo/backend/pagination';
import { Role } from '../../prisma/generated/client';
import { IsIn, IsOptional, IsString, IsUUID } from 'class-validator';

export class ListUsersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: Role })
  @IsOptional()
  @IsIn(Object.values(Role))
  role?: Role;

  @ApiPropertyOptional({
    description: 'Matches name or email, case-insensitive.',
  })
  @IsOptional()
  @Transform(toCleanText)
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Only current members of this academy. Ignored without `academies:read`.',
  })
  @IsOptional()
  @IsUUID()
  academy_id?: string;
}
