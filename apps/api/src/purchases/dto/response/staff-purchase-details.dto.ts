import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { RefundRequestResponseDto } from './refund-request.dto';
import { StaffPurchaseResponseDto } from './staff-purchase.dto';

export class StaffPurchaseDetailsResponseDto extends StaffPurchaseResponseDto {
  @ApiProperty({ type: [RefundRequestResponseDto] })
  @Expose()
  @Type(() => RefundRequestResponseDto)
  refund_requests: RefundRequestResponseDto[];
}
