import { ApiProperty } from '@nestjs/swagger';
import { PurchaseStatus } from '../../prisma/generated/client';
import { Expose } from 'class-transformer';

export class PurchaseResponseDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ type: 'integer', description: 'The order number.' })
  @Expose()
  number: number;

  @ApiProperty({ format: 'uuid' })
  @Expose()
  course_id: string;

  @ApiProperty({ description: 'As it was when the purchase was made.' })
  @Expose()
  course_title: string;

  @ApiProperty({ enum: PurchaseStatus, enumName: 'PurchaseStatus' })
  @Expose()
  status: PurchaseStatus;

  @ApiProperty({ type: 'integer', description: 'US cents.' })
  @Expose()
  price_cents: number;

  @ApiProperty({
    format: 'date-time',
    description: 'Until when the price is held.',
  })
  @Expose()
  expires_at: Date;

  @ApiProperty({ format: 'date-time' })
  @Expose()
  created_at: Date;

  @ApiProperty({ nullable: true, type: String, format: 'date-time' })
  @Expose()
  completed_at: Date | null;

  @ApiProperty({ nullable: true, type: String, format: 'date-time' })
  @Expose()
  refunded_at: Date | null;
}
