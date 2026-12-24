/** A currency and its number of decimals. */
export enum Asset {
  USD = 'USD/2',
}

export const WORLD_ACCOUNT = 'world';

export const ACCOUNT_ADDRESS_PATTERN = /^[a-zA-Z0-9_-]+(:[a-zA-Z0-9_-]+)*$/;

export const METADATA_KEY_PATTERN = /^[a-z][a-z0-9_]*$/;
export const RESERVED_METADATA_KEYS: readonly string[] = [
  'created_by',
  'reason',
  'reverts',
  'reverted_by',
];

/** Idempotency keys of reverts. A `reference` shares their namespace. */
export const REVERT_KEY_PREFIX = 'revert:';

export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 100;
