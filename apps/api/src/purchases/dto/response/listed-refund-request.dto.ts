import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform, Type } from 'class-transformer';
import type { StaffRefundRequest } from '../../types/purchases.types';
import { MyPurchaseResponseDto } from './my-purchase.dto';
import { RefundRequestResponseDto } from './refund-request.dto';
import { StudentRefDto } from './staff-purchase.dto';

export class ListedRefundRequestResponseDto extends RefundRequestResponseDto {
  @ApiProperty({ type: () => StudentRefDto })
  @Expose()
  @Transform(({ obj }: { obj: StaffRefundRequest }) => obj.purchase.student)
  @Type(() => StudentRefDto)
  student: StudentRefDto;

  @ApiProperty({ type: () => MyPurchaseResponseDto })
  @Expose()
  @Type(() => MyPurchaseResponseDto)
  purchase: MyPurchaseResponseDto;
}
