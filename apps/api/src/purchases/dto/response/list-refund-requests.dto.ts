import { ApiProperty } from '@nestjs/swagger';
import {
  PaginationMetadataDto,
  type ListResponseDto,
} from '@repo/backend/pagination';
import { Expose, Type } from 'class-transformer';
import { ListedRefundRequestResponseDto } from './listed-refund-request.dto';

export class ListRefundRequestsResponseDto implements ListResponseDto<ListedRefundRequestResponseDto> {
  @ApiProperty({ type: [ListedRefundRequestResponseDto] })
  @Expose()
  @Type(() => ListedRefundRequestResponseDto)
  data: ListedRefundRequestResponseDto[];

  @ApiProperty({ type: () => PaginationMetadataDto })
  @Expose()
  @Type(() => PaginationMetadataDto)
  meta: PaginationMetadataDto;
}
