import type { RequestUser } from '../../src/iam/types/auth.types';
import { LedgerTransactionResponseDto } from '../../src/ledger/dto/response/ledger-transaction.dto';
import { Asset } from '../../src/ledger/ledger.constants';
import { LedgerController } from '../../src/ledger/ledger.controller';
import type { LedgerFacade } from '../../src/ledger/ledger.facade';
import { ledgerTransaction } from '../helpers/ledger';

describe('LedgerController', () => {
  const ledger = {
    createTransactions: jest.fn(),
    revertTransaction: jest.fn(),
  };
  const controller = new LedgerController(ledger as unknown as LedgerFacade);
  const admin = { id: 'admin-1' } as RequestUser;

  beforeEach(() => jest.resetAllMocks());

  it('create saves the admin and never passes an overdraft', async () => {
    ledger.createTransactions.mockResolvedValue([ledgerTransaction()]);
    const dto = {
      reference: 'BC-1',
      postings: [
        { source: 'a', destination: 'b', asset: Asset.USD, amount: 1 },
      ],
      metadata: { type: 'adjustment' },
      reason: 'Fix',
    };

    await expect(
      controller.create({ ...dto, overdraft: ['a'] } as never, admin),
    ).resolves.toBeInstanceOf(LedgerTransactionResponseDto);
    expect(ledger.createTransactions).toHaveBeenCalledWith([
      { ...dto, created_by: 'admin-1' },
    ]);
  });

  it('revert saves the admin', async () => {
    ledger.revertTransaction.mockResolvedValue(
      ledgerTransaction({ reverts: 1 }),
    );

    await controller.revert(1, { reason: 'Twice', force: true }, admin);

    expect(ledger.revertTransaction).toHaveBeenCalledWith(1, {
      reason: 'Twice',
      force: true,
      metadata: undefined,
      created_by: 'admin-1',
    });
  });
});
