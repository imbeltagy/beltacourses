import { Asset } from '../../src/ledger/ledger.constants';
import { LedgerMapper } from '../../src/ledger/ledger.mapper';
import { LedgerAccountResponseDto } from '../../src/ledger/dto/response/ledger-account.dto';
import { LedgerTransactionResponseDto } from '../../src/ledger/dto/response/ledger-transaction.dto';
import { ledgerTransaction } from '../helpers/ledger';

describe('LedgerMapper', () => {
  it('maps a transaction and drops unknown fields', () => {
    const dto = LedgerMapper.toDto({
      ...ledgerTransaction(),
      internal: 'x',
    } as never);

    expect(dto).toBeInstanceOf(LedgerTransactionResponseDto);
    expect({ ...dto }).toEqual(ledgerTransaction());
  });

  it('maps a list', () => {
    const meta = { total: 1, page_size: 25, next: null, previous: null };
    const dto = LedgerMapper.toListDto({ data: [ledgerTransaction()], meta });

    expect(dto.data[0]).toBeInstanceOf(LedgerTransactionResponseDto);
    expect({ ...dto.meta }).toEqual(meta);
  });

  it('maps an account', () => {
    const account = {
      address: 'users:1',
      balances: [{ asset: Asset.USD, balance: 5 }],
    };
    const dto = LedgerMapper.toAccountDto(account);

    expect(dto).toBeInstanceOf(LedgerAccountResponseDto);
    expect(dto).toEqual(account);
  });

  it('splits a metadata filter at its first colon', () => {
    expect(
      LedgerMapper.toListQuery({
        page_size: 25,
        metadata: ['type:sale', 'link:https://x.test'],
      }),
    ).toEqual({
      page_size: 25,
      metadata: { type: 'sale', link: 'https://x.test' },
    });
  });
});
