import type { Asset } from './ledger.constants';

export type LedgerMetadata = Record<string, string>;

export type LedgerPosting = {
  source: string;
  destination: string;
  asset: Asset;
  /** In the smallest unit of the asset. */
  amount: number;
};

/** Who asked for a change and why. Saved in the reserved metadata keys. */
export type LedgerAudit = {
  created_by?: string;
  reason?: string;
};

export type NewLedgerTransaction = LedgerAudit & {
  /** Unique, and also the idempotency key: repeat it only with the same data. */
  reference: string;
  postings: LedgerPosting[];
  metadata?: LedgerMetadata;
  /** The sources that may go below zero. */
  overdraft?: string[];
};

export type NewLedgerRevert = LedgerAudit & {
  /** Reverts even if an account no longer holds the money. */
  force?: boolean;
  metadata?: LedgerMetadata;
};

export type LedgerBalance = { asset: Asset; balance: number };

export type LedgerAccount = { address: string; balances: LedgerBalance[] };

export type LedgerTransaction = {
  id: number;
  /** Null on a revert. */
  reference: string | null;
  postings: LedgerPosting[];
  /** Without the reserved keys. */
  metadata: LedgerMetadata;
  created_at: Date;
  created_by: string | null;
  reason: string | null;
  /** Id of the transaction this one reverts. */
  reverts: number | null;
  /** Id of the transaction that reverts this one. */
  reverted_by: number | null;
  reverted_at: Date | null;
  balances_after: (LedgerBalance & { account: string })[];
};

export type LedgerFilters = {
  account?: string;
  reference?: string;
  metadata?: LedgerMetadata;
  /** Inclusive. */
  from?: Date;
  /** Exclusive. */
  to?: Date;
};

export type LedgerListQuery = LedgerFilters & {
  page_size: number;
  /** Decides the page. Refused with other filters than the list it comes from. */
  cursor?: string;
};

export type LedgerPage = {
  data: LedgerTransaction[];
  page_size: number;
  next: string | null;
  previous: string | null;
};

export type LedgerList = {
  data: LedgerTransaction[];
  meta: Omit<LedgerPage, 'data'> & { total: number };
};
