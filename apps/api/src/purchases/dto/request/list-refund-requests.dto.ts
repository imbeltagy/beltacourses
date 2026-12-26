import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@repo/backend/pagination';
import { blankToUndefined } from '@repo/backend/transforms';
import { RefundRequestStatus } from '../../prisma/generated/client';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional } from 'class-validator';

export class ListRefundRequestsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: RefundRequestStatus,
    description: '`pending` comes oldest first, anything else newest first.',
  })
  @IsOptional()
  @Transform(blankToUndefined)
  @IsIn(Object.values(RefundRequestStatus))
  status?: RefundRequestStatus;
}
