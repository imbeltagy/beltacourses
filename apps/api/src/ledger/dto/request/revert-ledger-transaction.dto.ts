import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import type { LedgerMetadata } from '../../ledger.types';

export class RevertLedgerTransactionDto {
  @ApiProperty({ maxLength: 1000, example: 'Recorded twice' })
  @IsString()
  @Matches(/\S/, { message: 'reason must not be blank' })
  @MaxLength(1000)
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
