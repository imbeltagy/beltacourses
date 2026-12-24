import { ApiProperty } from '@nestjs/swagger';
import {
  PaginationMetadataDto,
  type ListResponseDto,
} from '@repo/backend/pagination';
import { Expose, Type } from 'class-transformer';
import { StaffPurchaseResponseDto } from './staff-purchase.dto';

export class ListPurchasesResponseDto implements ListResponseDto<StaffPurchaseResponseDto> {
  @ApiProperty({ type: [StaffPurchaseResponseDto] })
  @Expose()
  @Type(() => StaffPurchaseResponseDto)
  data: StaffPurchaseResponseDto[];

  @ApiProperty({ type: () => PaginationMetadataDto })
  @Expose()
  @Type(() => PaginationMetadataDto)
  meta: PaginationMetadataDto;
}
