import { FORMANCE_METADATA_PREFIX, REVERTS_KEY } from './formance.constants';
import type { FormanceTransaction, FormanceVolumes } from './formance.types';
import { RESERVED_METADATA_KEYS, type Asset } from './ledger.constants';
import type {
  LedgerBalance,
  LedgerPosting,
  LedgerTransaction,
} from './ledger.types';

export function toBalances(volumes: FormanceVolumes): LedgerBalance[] {
  return Object.entries(volumes).map(([asset, { balance }]) => ({
    asset: asset as Asset,
    balance,
  }));
}

export function toTransaction(
  transaction: FormanceTransaction,
): LedgerTransaction {
  const { metadata, revertedAt, postCommitVolumes = {} } = transaction;
  const reverts = metadata[REVERTS_KEY];
  return {
    id: transaction.id,
    reference: transaction.reference ?? null,
    postings: transaction.postings as LedgerPosting[],
    metadata: Object.fromEntries(
      Object.entries(metadata).filter(
        ([key]) =>
          !RESERVED_METADATA_KEYS.includes(key) &&
          !key.startsWith(FORMANCE_METADATA_PREFIX),
      ),
    ),
    created_at: new Date(transaction.timestamp),
    created_by: metadata.created_by ?? null,
    reason: metadata.reason ?? null,
    reverts: reverts === undefined ? null : Number(reverts),
    reverted_by: null,
    reverted_at: revertedAt ? new Date(revertedAt) : null,
    balances_after: Object.entries(postCommitVolumes).flatMap(
      ([account, volumes]) =>
        toBalances(volumes).map((balance) => ({ account, ...balance })),
    ),
  };
}
