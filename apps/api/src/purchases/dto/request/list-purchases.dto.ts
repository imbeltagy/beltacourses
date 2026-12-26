import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@repo/backend/pagination';
import { blankToUndefined, toCleanText, trim } from '@repo/backend/transforms';
import { PurchaseStatus } from '../../prisma/generated/client';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString } from 'class-validator';

export class ListPurchasesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description:
      'Matches the course title, case-insensitive, or is a purchase number, such as `BC-7` or `7`.',
  })
  @IsOptional()
  @Transform(toCleanText)
  @Transform(trim)
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: PurchaseStatus })
  @IsOptional()
  @Transform(blankToUndefined)
  @IsIn(Object.values(PurchaseStatus))
  status?: PurchaseStatus;
}
