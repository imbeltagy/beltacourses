import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsObject, IsOptional } from 'class-validator';
import { IsReason } from '../../decorators/is-reason.decorator';
import { MAX_REASON_LENGTH } from '../../ledger.constants';
import type { LedgerMetadata } from '../../ledger.types';

export class RevertLedgerTransactionDto {
  @ApiProperty({ maxLength: MAX_REASON_LENGTH, example: 'Recorded twice' })
  @IsReason()
  reason: string;

  @ApiPropertyOptional({
    default: false,
    description:
      'Reverts even if an account no longer holds the money. Its balance goes below zero.',
  })
  @IsOptional()
  @IsBoolean()
  force?: boolean;

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: { type: 'string' },
    description: 'String pairs with snake_case keys.',
    example: { type: 'refund' },
  })
  @IsOptional()
  @IsObject()
  metadata?: LedgerMetadata;
}
