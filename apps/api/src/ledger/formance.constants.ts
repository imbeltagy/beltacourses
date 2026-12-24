export const FORMANCE_URL = process.env.FORMANCE_URL;
export const FORMANCE_LEDGER = process.env.FORMANCE_LEDGER;

export const FORMANCE_TIMEOUT_MS = 5_000;
export const FORMANCE_HEALTH_TIMEOUT_MS = 1_000;

export const FORMANCE_METADATA_PREFIX = 'com.formance.';
/** Formance has no error codes for these two, only texts. */
export const CANCELED_TEXT = 'context canceled';
export const IDEMPOTENCY_CONFLICT_TEXT = 'invalid idempotency hash';

/** Set by Formance on a revert: the id of the original transaction. */
export const REVERTS_KEY = `${FORMANCE_METADATA_PREFIX}spec/state/reverts`;
