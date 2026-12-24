import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { PurchaseResponseDto } from './purchase.dto';

export class PendingPurchaseResponseDto {
  @ApiProperty({ nullable: true, type: () => PurchaseResponseDto })
  @Expose()
  @Type(() => PurchaseResponseDto)
  purchase: PurchaseResponseDto | null;
}
