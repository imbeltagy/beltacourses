import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { RefundRequestResponseDto } from './refund-request.dto';
import { StaffPurchaseResponseDto, StudentRefDto } from './staff-purchase.dto';

export class RefundRequestDetailsResponseDto extends RefundRequestResponseDto {
  @ApiProperty({ type: () => StudentRefDto })
  @Expose()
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
