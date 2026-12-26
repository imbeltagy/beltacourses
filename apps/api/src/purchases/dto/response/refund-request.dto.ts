import { ApiProperty } from '@nestjs/swagger';
import { RefundRequestStatus } from '../../prisma/generated/client';
import { Expose } from 'class-transformer';

export class RefundRequestResponseDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  reason: string;

  @ApiProperty({
    enum: RefundRequestStatus,
    enumName: 'RefundRequestStatus',
  })
  @Expose()
  status: RefundRequestStatus;

  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Why it was rejected.',
  })
  @Expose()
  decision_reason: string | null;

  @ApiProperty({ format: 'date-time' })
  @Expose()
  created_at: Date;

  @ApiProperty({ nullable: true, type: String, format: 'date-time' })
  @Expose()
  decided_at: Date | null;
}
