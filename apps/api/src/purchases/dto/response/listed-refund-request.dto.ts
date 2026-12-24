import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { PurchaseResponseDto } from './purchase.dto';
import { RefundRequestResponseDto } from './refund-request.dto';
import { StudentRefDto } from './staff-purchase.dto';

export class ListedRefundRequestResponseDto extends RefundRequestResponseDto {
  @ApiProperty({ type: () => StudentRefDto })
  @Expose()
  @Type(() => StudentRefDto)
  student: StudentRefDto;

  @ApiProperty({ type: () => PurchaseResponseDto })
  @Expose()
  @Type(() => PurchaseResponseDto)
  purchase: PurchaseResponseDto;
}
