import { plainToInstance } from 'class-transformer';
import type { ListLedgerTransactionsQueryDto } from './dto/request/list-ledger-transactions.dto';
import { LedgerAccountResponseDto } from './dto/response/ledger-account.dto';
import { LedgerTransactionResponseDto } from './dto/response/ledger-transaction.dto';
import { ListLedgerTransactionsResponseDto } from './dto/response/list-ledger-transactions.dto';
import type {
  LedgerAccount,
  LedgerList,
  LedgerListQuery,
  LedgerTransaction,
} from './ledger.types';

export class LedgerMapper {
  static toDto(transaction: LedgerTransaction): LedgerTransactionResponseDto {
    return plainToInstance(LedgerTransactionResponseDto, transaction, {
      excludeExtraneousValues: true,
    });
  }

  static toListDto(list: LedgerList): ListLedgerTransactionsResponseDto {
    return plainToInstance(ListLedgerTransactionsResponseDto, list, {
      excludeExtraneousValues: true,
    });
  }

  static toAccountDto(account: LedgerAccount): LedgerAccountResponseDto {
    return plainToInstance(LedgerAccountResponseDto, account, {
      excludeExtraneousValues: true,
    });
  }

  /** `metadata` arrives as `key:value` strings. */
  static toListQuery({
    metadata,
    ...query
  }: ListLedgerTransactionsQueryDto): LedgerListQuery {
    if (!metadata) return query;
    const pairs = metadata.map((pair) => {
      const separator = pair.indexOf(':');
      return [pair.slice(0, separator), pair.slice(separator + 1)];
    });
    return {
      ...query,
      metadata: Object.fromEntries(pairs) as Record<string, string>,
    };
  }
}
