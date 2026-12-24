import { AppException, ErrorCode } from '@repo/backend/errors';
import type { FormanceAdapter } from '../../src/ledger/formance.adapter';
import { Asset } from '../../src/ledger/ledger.constants';
import { LedgerService } from '../../src/ledger/ledger.service';
import type { NewLedgerTransaction } from '../../src/ledger/ledger.types';
import { errorWith } from '../helpers/error-with';
import { ledgerTransaction } from '../helpers/ledger';

const deposit = (
  overrides: Partial<NewLedgerTransaction> = {},
): NewLedgerTransaction => ({
  reference: 'BC-1',
  postings: [
    {
      source: 'world',
      destination: 'users:1:wallet',
      asset: Asset.USD,
      amount: 500,
    },
  ],
  ...overrides,
});

const depositOf = (posting: object) =>
  deposit({ postings: [{ ...deposit().postings[0]!, ...posting }] });

describe('LedgerService', () => {
  const formance = {
    ledgerExists: jest.fn(),
    createTransactions: jest.fn(),
    revertTransaction: jest.fn(),
    updateMetadata: jest.fn(),
    getTransaction: jest.fn(),
    listTransactions: jest.fn(),
    countTransactions: jest.fn(),
    findRevertIds: jest.fn(),
    getBalances: jest.fn(),
  };
  const service = new LedgerService(formance as unknown as FormanceAdapter);

  beforeEach(() => jest.resetAllMocks());

  describe('isAvailable', () => {
    it.each([true, false])('is %s as the ledger exists', async (exists) => {
      formance.ledgerExists.mockResolvedValue(exists);
      await expect(service.isAvailable()).resolves.toBe(exists);
      expect(formance.ledgerExists).toHaveBeenCalledWith(1000);
    });

    it('is false when Formance is unreachable', async () => {
      formance.ledgerExists.mockRejectedValue(
        new AppException(ErrorCode.LEDGER_UNAVAILABLE),
      );
      await expect(service.isAvailable()).resolves.toBe(false);
    });
  });

  describe('createTransactions', () => {
    it('saves who and why in the metadata', async () => {
      formance.createTransactions.mockResolvedValue([ledgerTransaction()]);

      await expect(
        service.createTransactions([
          deposit({
            metadata: { type: 'sale' },
            overdraft: ['users:2:wallet'],
            created_by: 'admin-1',
            reason: 'Missing deposit',
          }),
        ]),
      ).resolves.toEqual([ledgerTransaction()]);

      expect(formance.createTransactions).toHaveBeenCalledWith([
        {
          reference: 'BC-1',
          postings: deposit().postings,
          overdraft: ['users:2:wallet'],
          metadata: {
            type: 'sale',
            created_by: 'admin-1',
            reason: 'Missing deposit',
          },
        },
      ]);
    });

    it.each<[string, NewLedgerTransaction[]]>([
      ['an empty list', []],
      ['an empty reference', [deposit({ reference: '' })]],
      ['the reference of a revert', [deposit({ reference: 'revert:1' })]],
      ['no postings', [deposit({ postings: [] })]],
      ['a malformed source', [depositOf({ source: 'users::1' })]],
      ['a malformed destination', [depositOf({ destination: 'a b' })]],
      ['an unknown asset', [depositOf({ asset: 'USD/5' })]],
      ['a zero amount', [depositOf({ amount: 0 })]],
      ['a negative amount', [depositOf({ amount: -1 })]],
      ['a fraction', [depositOf({ amount: 1.5 })]],
      ['an unsafe integer', [depositOf({ amount: 2 ** 53 })]],
      ['a malformed overdraft account', [deposit({ overdraft: ['$x'] })]],
      ['a reserved key', [deposit({ metadata: { created_by: 'x' } })]],
      [
        'a Formance key',
        [deposit({ metadata: { 'com.formance.spec/state/reverts': '1' } })],
      ],
      ['a key in another case', [deposit({ metadata: { courseId: '1' } })]],
      [
        'a value that is not a string',
        [deposit({ metadata: { course_id: 1 as unknown as string } })],
      ],
      [
        'more than Formance accepts',
        Array.from({ length: 101 }, () => deposit()),
      ],
      ['a long reference', [deposit({ reference: 'x'.repeat(256) })]],
      ['a long address', [depositOf({ source: 'x'.repeat(256) })]],
      ['a NUL in the reference', [deposit({ reference: 'a\0' })]],
      ['a NUL in the reason', [deposit({ reason: 'a\0' })]],
      ['a NUL in the metadata', [deposit({ metadata: { type: 'a\0' } })]],
      ['one bad transaction in a list', [deposit(), depositOf({ amount: 0 })]],
    ])('refuses %s', async (_, transactions) => {
      await expect(service.createTransactions(transactions)).rejects.toThrow(
        errorWith(ErrorCode.VALIDATION_FAILED),
      );
      expect(formance.createTransactions).not.toHaveBeenCalled();
    });
  });

  describe('revertTransaction', () => {
    it('does not force unless asked', async () => {
      await service.revertTransaction(1, { reason: 'Twice' });
      expect(formance.revertTransaction).toHaveBeenCalledWith(1, {
        force: false,
        metadata: { reason: 'Twice' },
      });
    });

    it('passes force, the metadata and the admin', async () => {
      await service.revertTransaction(1, {
        force: true,
        metadata: { type: 'refund' },
        created_by: 'admin-1',
      });
      expect(formance.revertTransaction).toHaveBeenCalledWith(1, {
        force: true,
        metadata: { type: 'refund', created_by: 'admin-1' },
      });
    });

    it('refuses a reserved key', async () => {
      await expect(
        service.revertTransaction(1, { metadata: { reverts: '9' } }),
      ).rejects.toThrow(errorWith(ErrorCode.VALIDATION_FAILED));
    });
  });

  describe('updateMetadata', () => {
    it('saves, then returns the transaction', async () => {
      formance.getTransaction.mockResolvedValue(ledgerTransaction());

      await expect(
        service.updateMetadata(1, { course_id: '7' }),
      ).resolves.toEqual(ledgerTransaction());
      expect(formance.updateMetadata).toHaveBeenCalledWith(1, {
        course_id: '7',
      });
    });

    it('refuses a reserved key', async () => {
      await expect(service.updateMetadata(1, { reason: 'x' })).rejects.toThrow(
        errorWith(ErrorCode.VALIDATION_FAILED),
      );
      expect(formance.updateMetadata).not.toHaveBeenCalled();
    });
  });

  describe('getTransaction', () => {
    it('does not look for a revert when there is none', async () => {
      formance.getTransaction.mockResolvedValue(ledgerTransaction());

      await expect(service.getTransaction(1)).resolves.toEqual(
        ledgerTransaction(),
      );
      expect(formance.findRevertIds).not.toHaveBeenCalled();
    });

    it('adds the id of the revert', async () => {
      formance.getTransaction.mockResolvedValue(
        ledgerTransaction({ reverted_at: new Date() }),
      );
      formance.findRevertIds.mockResolvedValue(new Map([[1, 4]]));

      await expect(service.getTransaction(1)).resolves.toMatchObject({
        reverted_by: 4,
      });
    });
  });

  describe('listTransactions', () => {
    const page = { page_size: 25, next: 'n', previous: null };

    it('counts with the filters and looks up the reverts in one call', async () => {
      const reverted_at = new Date();
      formance.listTransactions.mockResolvedValue({
        ...page,
        data: [
          ledgerTransaction({ id: 3, reverted_at }),
          ledgerTransaction({ id: 2 }),
          ledgerTransaction({ id: 1, reverted_at }),
        ],
      });
      formance.countTransactions.mockResolvedValue(40);
      formance.findRevertIds.mockResolvedValue(
        new Map([
          [3, 5],
          [1, 4],
        ]),
      );
      const query = { account: 'users:1:wallet', page_size: 25, cursor: 'c' };

      const list = await service.listTransactions(query);

      expect(list.meta).toEqual({ total: 40, ...page });
      expect(list.data.map((t) => t.reverted_by)).toEqual([5, null, 4]);
      expect(formance.listTransactions).toHaveBeenCalledWith(query);
      expect(formance.countTransactions).toHaveBeenCalledWith({
        account: 'users:1:wallet',
      });
      expect(formance.findRevertIds).toHaveBeenCalledTimes(1);
      expect(formance.findRevertIds).toHaveBeenCalledWith([3, 1]);
    });

    it('refuses a malformed account', async () => {
      await expect(
        service.listTransactions({ account: 'users:', page_size: 25 }),
      ).rejects.toThrow(errorWith(ErrorCode.VALIDATION_FAILED));
    });
  });

  describe('getAccount', () => {
    it('returns the balance of every asset', async () => {
      formance.getBalances.mockResolvedValue([
        { asset: Asset.USD, balance: -20 },
      ]);
      await expect(service.getAccount('users:1')).resolves.toEqual({
        address: 'users:1',
        balances: [{ asset: Asset.USD, balance: -20 }],
      });
    });

    it('returns zero for an account that was never used', async () => {
      formance.getBalances.mockResolvedValue([]);
      await expect(service.getAccount('users:1')).resolves.toEqual({
        address: 'users:1',
        balances: [{ asset: Asset.USD, balance: 0 }],
      });
    });

    it('refuses a malformed address', async () => {
      await expect(service.getAccount('../transactions')).rejects.toThrow(
        errorWith(ErrorCode.VALIDATION_FAILED),
      );
    });
  });
});
