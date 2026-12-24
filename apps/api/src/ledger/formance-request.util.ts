import { isDeepStrictEqual } from 'node:util';
import { MAX_PAGE_SIZE, WORLD_ACCOUNT } from './ledger.constants';
import type { LedgerFilters, NewLedgerTransaction } from './ledger.types';

export function toLedgerUrl(formanceUrl: string, ledger: string): string {
  return `${formanceUrl.replace(/\/+$/, '')}/v2/${encodeURIComponent(ledger)}`;
}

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

function toFilterClauses(filters: LedgerFilters): object[] {
  const { account, reference, metadata = {}, from, to } = filters;
  return [
    ...(account ? [{ $match: { account } }] : []),
    ...(reference ? [{ $match: { reference } }] : []),
    ...Object.keys(metadata)
      .sort()
      .map((key) => ({ $match: { [`metadata[${key}]`]: metadata[key] } })),
    ...(from ? [{ $gte: { timestamp: from.toISOString() } }] : []),
    ...(to ? [{ $lt: { timestamp: to.toISOString() } }] : []),
  ];
}

/** What the `query` parameter holds, or null without a filter. */
export function toFormanceFilter(filters: LedgerFilters): object | null {
  const clauses = toFilterClauses(filters);
  return clauses.length > 0 ? { $and: clauses } : null;
}

/** Formance also reads the filter from a GET body, which `fetch` cannot send. */
export function toQueryParam(filters: LedgerFilters): { query?: string } {
  const filter = toFormanceFilter(filters);
  return filter ? { query: JSON.stringify(filter) } : {};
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
 * Accepts only what Formance writes in a cursor of a list with these filters. It
 * answers 500 to some other cursors and puts `column` in the SQL of one with an
 * `offset`. It also ignores the case of the keys, so they are compared exactly.
 */
export function isCursorOf(filters: LedgerFilters, cursor: string): boolean {
  let decoded: Record<string, unknown> | null;
  try {
    decoded = JSON.parse(
      Buffer.from(cursor, 'base64url').toString(),
    ) as typeof decoded;
  } catch {
    return false;
  }
  if (typeof decoded !== 'object' || decoded === null) return false;

  return (
    Object.keys(decoded).every((key) => CURSOR_KEYS.includes(key)) &&
    decoded.column === 'id' &&
    decoded.order === 1 &&
    isPositiveInteger(decoded.pageSize) &&
    decoded.pageSize <= MAX_PAGE_SIZE &&
    isPositiveInteger(decoded.bottom) &&
    isPositiveInteger(decoded.paginationID) &&
    typeof decoded.reverse === 'boolean' &&
    isDeepStrictEqual(decoded.filters, {
      pit: null,
      oot: null,
      qb: toFormanceFilter(filters),
      expand: ['volumes'],
      opts: null,
    })
  );
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) > 0;
}
