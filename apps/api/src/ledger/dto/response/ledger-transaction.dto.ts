import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { Asset } from '../../ledger.constants';
import type {
  LedgerBalance,
  LedgerMetadata,
  LedgerPosting,
  LedgerTransaction,
} from '../../ledger.types';

export class LedgerPostingResponseDto implements LedgerPosting {
  @ApiProperty({ example: 'world' })
  @Expose()
  source: string;

  @ApiProperty({ example: 'users:42:wallet' })
  @Expose()
  destination: string;

  @ApiProperty({ enum: Asset, example: Asset.USD })
  @Expose()
  asset: Asset;

  @ApiProperty({ description: 'In the smallest unit.', example: 1999 })
  @Expose()
  amount: number;
}

export class LedgerBalanceAfterResponseDto implements LedgerBalance {
  @ApiProperty({ example: 'users:42:wallet' })
  @Expose()
  account: string;

  @ApiProperty({ enum: Asset, example: Asset.USD })
  @Expose()
  asset: Asset;

  @ApiProperty({ description: 'In the smallest unit.', example: 4500 })
  @Expose()
  balance: number;
}

export class LedgerTransactionResponseDto implements LedgerTransaction {
  @ApiProperty({ example: 12 })
  @Expose()
  id: number;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Null on a revert.',
    example: 'BC-10495',
  })
  @Expose()
  reference: string | null;

  @ApiProperty({ type: [LedgerPostingResponseDto] })
  @Expose()
  @Type(() => LedgerPostingResponseDto)
  postings: LedgerPostingResponseDto[];

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'string' },
    example: { type: 'sale' },
  })
  @Expose()
  metadata: LedgerMetadata;

  @ApiProperty({ format: 'date-time' })
  @Expose()
  created_at: Date;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Id of the admin. Null when the system recorded it.',
  })
  @Expose()
  created_by: string | null;

  @ApiProperty({ type: String, nullable: true })
  @Expose()
  reason: string | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Id of the transaction this one reverts.',
  })
  @Expose()
  reverts: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Id of the transaction that reverts this one.',
  })
  @Expose()
  reverted_by: number | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  @Expose()
  reverted_at: Date | null;

  @ApiProperty({
    type: [LedgerBalanceAfterResponseDto],
    description: 'The balance of each account right after this transaction.',
  })
  @Expose()
  @Type(() => LedgerBalanceAfterResponseDto)
  balances_after: LedgerBalanceAfterResponseDto[];
}
