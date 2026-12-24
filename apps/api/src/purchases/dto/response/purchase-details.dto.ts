import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MyPurchaseResponseDto } from './my-purchase.dto';
import { RefundRequestResponseDto } from './refund-request.dto';

export class PurchaseDetailsResponseDto extends MyPurchaseResponseDto {
  @ApiProperty({
    type: [RefundRequestResponseDto],
    description: 'The newest first.',
  })
  @Expose()
  @Type(() => RefundRequestResponseDto)
  refund_requests: RefundRequestResponseDto[];
}
