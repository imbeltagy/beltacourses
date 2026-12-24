import { Asset } from '../../src/ledger/ledger.constants';
import type { LedgerTransaction } from '../../src/ledger/ledger.types';

/** A sale of $5.00, as the service returns it. */
export const ledgerTransaction = (
  overrides: Partial<LedgerTransaction> = {},
): LedgerTransaction => ({
  id: 1,
  reference: 'BC-1',
  postings: [
    {
      source: 'world',
      destination: 'users:1:wallet',
      asset: Asset.USD,
      amount: 500,
    },
  ],
  metadata: { type: 'sale' },
  created_at: new Date('2026-12-01T10:00:00.000Z'),
  created_by: null,
  reason: null,
  reverts: null,
  reverted_by: null,
  reverted_at: null,
  balances_after: [
    { account: 'users:1:wallet', asset: Asset.USD, balance: 500 },
  ],
  ...overrides,
});
