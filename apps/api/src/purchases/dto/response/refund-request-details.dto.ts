import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform, Type } from 'class-transformer';
import type { StaffRefundRequest } from '../../types/purchases.types';
import { RefundRequestResponseDto } from './refund-request.dto';
import { StaffPurchaseResponseDto, StudentRefDto } from './staff-purchase.dto';

export class RefundRequestDetailsResponseDto extends RefundRequestResponseDto {
  @ApiProperty({ type: () => StudentRefDto })
  @Expose()
  @Transform(({ obj }: { obj: StaffRefundRequest }) => obj.purchase.student)
  @Type(() => StudentRefDto)
  student: StudentRefDto;

  @ApiProperty({
    type: () => StaffPurchaseResponseDto,
    description: 'With its dates and its stored split.',
  })
  @Expose()
  @Type(() => StaffPurchaseResponseDto)
  purchase: StaffPurchaseResponseDto;

  @ApiProperty({ type: 'integer', minimum: 0, maximum: 100 })
  @Expose()
  progress_percent: number;
}
