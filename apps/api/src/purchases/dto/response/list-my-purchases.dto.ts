import { ApiProperty } from '@nestjs/swagger';
import {
  PaginationMetadataDto,
  type ListResponseDto,
} from '@repo/backend/pagination';
import { Expose, Type } from 'class-transformer';
import { PurchaseResponseDto } from './purchase.dto';

export class ListMyPurchasesResponseDto implements ListResponseDto<PurchaseResponseDto> {
  @ApiProperty({ type: [PurchaseResponseDto] })
  @Expose()
  @Type(() => PurchaseResponseDto)
  data: PurchaseResponseDto[];

  @ApiProperty({ type: () => PaginationMetadataDto })
  @Expose()
  @Type(() => PaginationMetadataDto)
  meta: PaginationMetadataDto;
}
