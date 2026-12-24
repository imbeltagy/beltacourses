/** A currency and its number of decimals. */
export enum Asset {
  USD = 'USD/2',
}

export const WORLD_ACCOUNT = 'world';

export const ACCOUNT_ADDRESS_PATTERN = /^[a-zA-Z0-9_-]+(:[a-zA-Z0-9_-]+)*$/;

const METADATA_KEY = '[a-z][a-z0-9_]*';
export const METADATA_KEY_PATTERN = new RegExp(`^${METADATA_KEY}$`);
/** `key:value` */
export const METADATA_FILTER_PATTERN = new RegExp(`^${METADATA_KEY}:`);
export const RESERVED_METADATA_KEYS: readonly string[] = [
  'created_by',
  'reason',
  'reverts',
  'reverted_by',
];

/** Idempotency keys of reverts. A `reference` shares their namespace. */
export const REVERT_KEY_PREFIX = 'revert:';

/** Formance accepts no more in one request. */
export const MAX_TRANSACTIONS = 100;
/** Formance cannot save a longer reference, and fails on a much longer address. */
export const MAX_IDENTIFIER_LENGTH = 255;
export const MAX_REASON_LENGTH = 1000;

export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 100;
