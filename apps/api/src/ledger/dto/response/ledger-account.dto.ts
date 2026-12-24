import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { Asset } from '../../ledger.constants';
import type { LedgerAccount, LedgerBalance } from '../../ledger.types';

export class LedgerBalanceResponseDto implements LedgerBalance {
  @ApiProperty({ enum: Asset, example: Asset.USD })
  @Expose()
  asset: Asset;

  @ApiProperty({ description: 'In the smallest unit.', example: 4500 })
  @Expose()
  balance: number;
}

export class LedgerAccountResponseDto implements LedgerAccount {
  @ApiProperty({ example: 'users:42:wallet' })
  @Expose()
  address: string;

  @ApiProperty({
    type: [LedgerBalanceResponseDto],
    description: 'One entry for every asset.',
  })
  @Expose()
  @Type(() => LedgerBalanceResponseDto)
  balances: LedgerBalanceResponseDto[];
}
