import { ApiProperty } from '@nestjs/swagger';
import {
  PaginationMetadataDto,
  type ListResponseDto,
} from '@repo/backend/pagination';
import { Expose, Type } from 'class-transformer';
import { MyPurchaseResponseDto } from './my-purchase.dto';

export class ListMyPurchasesResponseDto implements ListResponseDto<MyPurchaseResponseDto> {
  @ApiProperty({ type: [MyPurchaseResponseDto] })
  @Expose()
  @Type(() => MyPurchaseResponseDto)
  data: MyPurchaseResponseDto[];

  @ApiProperty({ type: () => PaginationMetadataDto })
  @Expose()
  @Type(() => PaginationMetadataDto)
  meta: PaginationMetadataDto;
}
