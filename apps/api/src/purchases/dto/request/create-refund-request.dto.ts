import { ApiProperty } from '@nestjs/swagger';
import { toCleanText, trim } from '@repo/backend/transforms';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { REFUND_REASON_MAX_LENGTH } from '../../constants/purchases.constants';

export class CreateRefundRequestDto {
  @ApiProperty({
    maxLength: REFUND_REASON_MAX_LENGTH,
    description: 'Why the student wants the money back.',
  })
  @Transform(toCleanText)
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(REFUND_REASON_MAX_LENGTH)
  reason: string;
}
