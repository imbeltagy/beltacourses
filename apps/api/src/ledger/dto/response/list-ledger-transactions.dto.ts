import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import type { LedgerList } from '../../ledger.types';
import { LedgerTransactionResponseDto } from './ledger-transaction.dto';

export class LedgerListMetaResponseDto {
  @ApiProperty({
    description: 'Total transactions across every page.',
    example: 42,
  })
  @Expose()
  total: number;

  @ApiProperty({ example: 25 })
  @Expose()
  page_size: number;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Cursor of the older page.',
  })
  @Expose()
  next: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Cursor of the newer page.',
  })
  @Expose()
  previous: string | null;
}

export class ListLedgerTransactionsResponseDto implements LedgerList {
  @ApiProperty({ type: [LedgerTransactionResponseDto] })
  @Expose()
  @Type(() => LedgerTransactionResponseDto)
  data: LedgerTransactionResponseDto[];

  @ApiProperty({ type: LedgerListMetaResponseDto })
  @Expose()
  @Type(() => LedgerListMetaResponseDto)
  meta: LedgerListMetaResponseDto;
}
