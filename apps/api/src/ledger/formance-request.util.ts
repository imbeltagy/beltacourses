import { MAX_PAGE_SIZE, WORLD_ACCOUNT } from './ledger.constants';
import type { LedgerFilters, NewLedgerTransaction } from './ledger.types';

/** Postings when only `world` may go below zero, a Numscript otherwise. */
export function toMovement({ postings, overdraft = [] }: NewLedgerTransaction) {
  if (overdraft.length === 0) return { postings };

  const unbounded = new Set([WORLD_ACCOUNT, ...overdraft]);
  const declarations = postings.map(
    (_, i) => `  account $source${i}
  account $destination${i}
  monetary $amount${i}`,
  );
  const sends = postings.map(
    ({ source }, i) => `send $amount${i} (
  source = $source${i}${unbounded.has(source) ? ' allowing unbounded overdraft' : ''}
  destination = $destination${i}
)`,
  );
  return {
    script: {
      plain: `vars {\n${declarations.join('\n')}\n}\n${sends.join('\n')}`,
      vars: Object.fromEntries(
        postings.flatMap(({ source, destination, asset, amount }, i) => [
          [`source${i}`, source],
          [`destination${i}`, destination],
          [`amount${i}`, `${asset} ${amount}`],
        ]),
      ) as Record<string, string>,
    },
  };
}

export function toFilterClauses(filters: LedgerFilters): object[] {
  const { account, reference, metadata = {}, from, to } = filters;
  return [
    ...(account ? [{ $match: { account } }] : []),
    ...(reference ? [{ $match: { reference } }] : []),
    ...Object.entries(metadata).map(([key, value]) => ({
      $match: { [`metadata[${key}]`]: value },
    })),
    ...(from ? [{ $gte: { timestamp: from.toISOString() } }] : []),
    ...(to ? [{ $lt: { timestamp: to.toISOString() } }] : []),
  ];
}

/** Formance also reads the filter from a GET body, which `fetch` cannot send. */
export function toQueryParam(clauses: object[]): { query?: string } {
  return clauses.length > 0 ? { query: JSON.stringify({ $and: clauses }) } : {};
}

const CURSOR_KEYS = [
  'column',
  'order',
  'pageSize',
  'filters',
  'bottom',
  'paginationID',
  'reverse',
];

/**
 * Formance answers 500 to some malformed cursors, and puts `column` in the SQL of
 * a cursor with an `offset`. It ignores the case of the keys, so only the exact
 * ones are accepted.
 */
export function isCursor(cursor: string): boolean {
  let decoded: Record<string, unknown>;
  try {
    decoded = JSON.parse(Buffer.from(cursor, 'base64url').toString()) as Record<
      string,
      unknown
    >;
  } catch {
    return false;
  }
  if (typeof decoded !== 'object' || decoded === null) return false;

  const { column, order, pageSize } = decoded;
  return (
    Object.keys(decoded).every((key) => CURSOR_KEYS.includes(key)) &&
    column === 'id' &&
    (order === 0 || order === 1) &&
    Number.isInteger(pageSize) &&
    Number(pageSize) >= 1 &&
    Number(pageSize) <= MAX_PAGE_SIZE
  );
}
