import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import {
  FORMANCE_LEDGER,
  FORMANCE_TIMEOUT_MS,
  FORMANCE_URL,
} from './formance.constants';
import type {
  FormanceBulkResult,
  FormanceCursor,
  FormanceErrorBody,
  FormanceTransaction,
  FormanceVolumes,
} from './formance.types';
import {
  Asset,
  MAX_PAGE_SIZE,
  RESERVED_METADATA_KEYS,
  REVERT_KEY_PREFIX,
  WORLD_ACCOUNT,
} from './ledger.constants';
import type {
  LedgerBalance,
  LedgerFilters,
  LedgerListQuery,
  LedgerMetadata,
  LedgerPage,
  LedgerPosting,
  LedgerTransaction,
  NewLedgerTransaction,
} from './ledger.types';
import { WriteQueue } from './write-queue';

const FORMANCE_METADATA_PREFIX = 'com.formance.';
const REVERTS_KEY = `${FORMANCE_METADATA_PREFIX}spec/state/reverts`;

type FormanceResponse = { status: number; headers: Headers; body: unknown };

@Injectable()
export class FormanceAdapter implements OnModuleInit {
  private readonly logger = new Logger(FormanceAdapter.name);
  private readonly ledger: string;
  private readonly ledgerUrl: string;
  private ledgerConfirmed = false;
  private readonly writes = new WriteQueue(FORMANCE_TIMEOUT_MS, () =>
    this.unavailable('a write waited too long for its turn'),
  );

  constructor() {
    const missing = [
      ['FORMANCE_URL', FORMANCE_URL],
      ['FORMANCE_LEDGER', FORMANCE_LEDGER],
    ]
      .filter(([, value]) => !value)
      .map(([name]) => name);

    if (missing.length > 0 || !FORMANCE_URL || !FORMANCE_LEDGER) {
      throw new Error(
        `FormanceAdapter: missing required environment variables: ${missing.join(', ')}`,
      );
    }

    this.ledger = FORMANCE_LEDGER;
    this.ledgerUrl = `${FORMANCE_URL.replace(/\/+$/, '')}/v2/${encodeURIComponent(FORMANCE_LEDGER)}`;
  }

  async onModuleInit(): Promise<void> {
    let exists: boolean;
    try {
      exists = await this.ledgerExists();
    } catch {
      this.logger.warn('Starting without the ledger');
      return;
    }
    if (!exists) throw new Error(this.missingLedgerMessage());
  }

  async ledgerExists(): Promise<boolean> {
    const { status, body } = await this.send('');
    if (status === 200) {
      this.ledgerConfirmed = true;
      return true;
    }
    if (status === 404 && (body as FormanceErrorBody)?.errorCode) return false;
    throw this.unavailable(`unexpected status ${status}`);
  }

  /** All or nothing. */
  async createTransactions(
    transactions: NewLedgerTransaction[],
  ): Promise<LedgerTransaction[]> {
    const { data } = await this.write<{ data: FormanceBulkResult[] }>(
      '/_bulk?atomic=true',
      transactions.map((transaction) => ({
        action: 'CREATE_TRANSACTION',
        ik: transaction.reference,
        data: {
          reference: transaction.reference,
          metadata: transaction.metadata ?? {},
          ...toMovement(transaction),
        },
      })),
    );
    return data.map((result) =>
      toTransaction(result.data as FormanceTransaction),
    );
  }

  async revertTransaction(
    id: number,
    { force, metadata }: { force: boolean; metadata: LedgerMetadata },
  ): Promise<LedgerTransaction> {
    try {
      const { data } = await this.write<{ data: FormanceTransaction }>(
        `/transactions/${id}/revert?force=${force}`,
        { metadata },
        { 'Idempotency-Key': `${REVERT_KEY_PREFIX}${id}` },
      );
      return toTransaction(data);
    } catch (error) {
      // The key belongs to this revert, so other data means a second revert.
      if (hasCode(error, ErrorCode.LEDGER_REFERENCE_CONFLICT)) {
        throw new AppException(ErrorCode.LEDGER_ALREADY_REVERTED);
      }
      throw error;
    }
  }

  async updateMetadata(id: number, metadata: LedgerMetadata): Promise<void> {
    await this.write(`/transactions/${id}/metadata`, metadata);
  }

  async getTransaction(id: number): Promise<LedgerTransaction> {
    const { body } = await this.request(`/transactions/${id}?expand=volumes`);
    return toTransaction((body as { data: FormanceTransaction }).data);
  }

  async listTransactions({
    page_size,
    cursor,
    ...filters
  }: LedgerListQuery): Promise<LedgerPage> {
    if (cursor !== undefined && !isCursor(cursor)) {
      throw new AppException(ErrorCode.VALIDATION_FAILED, 'malformed cursor');
    }
    const page = await this.findPage(
      cursor === undefined
        ? {
            pageSize: String(page_size),
            expand: 'volumes',
            ...toQueryParam(toFilterClauses(filters)),
          }
        : { cursor },
    );
    return {
      data: page.data.map(toTransaction),
      page_size: page.pageSize,
      next: page.next ?? null,
      previous: page.previous ?? null,
    };
  }

  async countTransactions(filters: LedgerFilters): Promise<number> {
    const params = new URLSearchParams(toQueryParam(toFilterClauses(filters)));
    const { headers } = await this.request(
      `/transactions?${params.toString()}`,
      { method: 'HEAD' },
    );
    const count = headers.get('Count');
    if (count === null) throw this.unavailable('the count is missing');
    return Number(count);
  }

  /** Original transaction id to the id of its revert. */
  async findRevertIds(ids: number[]): Promise<Map<number, number>> {
    const clauses = ids.map((id) => ({
      $match: { [`metadata[${REVERTS_KEY}]`]: String(id) },
    }));
    const page = await this.findPage({
      pageSize: String(ids.length),
      query: JSON.stringify({ $or: clauses }),
    });
    return new Map(
      page.data.map((revert) => [
        Number(revert.metadata[REVERTS_KEY]),
        revert.id,
      ]),
    );
  }

  /** Empty for an account that was never used. */
  async getBalances(address: string): Promise<LedgerBalance[]> {
    try {
      const { body } = await this.request(
        `/accounts/${address}?expand=volumes`,
      );
      const { data } = body as { data: { volumes?: FormanceVolumes } };
      return toBalances(data.volumes ?? {});
    } catch (error) {
      if (hasCode(error, ErrorCode.LEDGER_TRANSACTION_NOT_FOUND)) return [];
      throw error;
    }
  }

  private async findPage(
    params: Record<string, string>,
  ): Promise<FormanceCursor<FormanceTransaction>['cursor']> {
    const { body } = await this.request(
      `/transactions?${new URLSearchParams(params).toString()}`,
    );
    return (body as FormanceCursor<FormanceTransaction>).cursor;
  }

  /**
   * When two API processes send the same request at once, Formance refuses the second instead
   * of returning the first result. The first is saved by then, so sending the
   * second again returns it.
   */
  private write<T>(
    path: string,
    body: unknown,
    headers?: Record<string, string>,
  ): Promise<T> {
    const init = post(body, headers);
    return this.writes.run(async () => {
      try {
        return (await this.request(path, init)).body as T;
      } catch (error) {
        if (
          hasCode(error, ErrorCode.LEDGER_REFERENCE_CONFLICT) ||
          hasCode(error, ErrorCode.LEDGER_ALREADY_REVERTED)
        ) {
          return (await this.request(path, init)).body as T;
        }
        throw error;
      }
    });
  }

  private async request(
    path: string,
    init?: RequestInit,
  ): Promise<FormanceResponse> {
    if (!this.ledgerConfirmed && !(await this.ledgerExists())) {
      throw this.unavailable(this.missingLedgerMessage());
    }
    const response = await this.send(path, init);
    if (response.status >= 400) {
      throw this.toException(response.body as FormanceErrorBody | undefined);
    }
    return response;
  }

  private async send(
    path: string,
    init?: RequestInit,
  ): Promise<FormanceResponse> {
    let response: Response;
    let body: unknown;
    try {
      response = await fetch(`${this.ledgerUrl}${path}`, {
        ...init,
        signal: AbortSignal.timeout(FORMANCE_TIMEOUT_MS),
      });
      const text = await response.text();
      body = text ? JSON.parse(text) : undefined;
    } catch (error) {
      throw this.unavailable('no readable answer', error);
    }
    if (response.status >= 500)
      throw this.unavailable(`status ${response.status}`);
    return { status: response.status, headers: response.headers, body };
  }

  private toException(body: FormanceErrorBody | undefined): Error {
    // The transactions after the failed one report a cancellation, not a cause.
    const failed = body?.data?.find(
      (result) =>
        result.errorCode && result.errorDescription !== 'context canceled',
    );
    const code = failed?.errorCode ?? body?.errorCode;
    const description = failed?.errorDescription ?? body?.errorMessage ?? '';

    switch (code) {
      case 'INSUFFICIENT_FUND':
        return new AppException(
          ErrorCode.LEDGER_INSUFFICIENT_FUNDS,
          description,
        );
      case 'ALREADY_REVERT':
        return new AppException(ErrorCode.LEDGER_ALREADY_REVERTED, description);
      case 'CONFLICT':
        return new AppException(
          ErrorCode.LEDGER_REFERENCE_CONFLICT,
          description,
        );
      case 'NOT_FOUND':
        return new AppException(
          ErrorCode.LEDGER_TRANSACTION_NOT_FOUND,
          description,
        );
      case 'VALIDATION':
        return new AppException(
          description.includes('invalid idempotency hash')
            ? ErrorCode.LEDGER_REFERENCE_CONFLICT
            : ErrorCode.VALIDATION_FAILED,
          description,
        );
      case undefined:
      case 'INTERNAL':
      case 'LEDGER_NOT_FOUND':
        return this.unavailable(`${code ?? 'no error code'} ${description}`);
      default:
        return new Error(
          `Formance refused the request: ${code} ${description}`,
        );
    }
  }

  /** The details are logged and not sent to the client. */
  private unavailable(message: string, cause?: unknown): AppException {
    this.logger.error(`Ledger unavailable: ${message}`, cause);
    return new AppException(ErrorCode.LEDGER_UNAVAILABLE);
  }

  private missingLedgerMessage(): string {
    return `The ledger "${this.ledger}" does not exist in Formance. Check FORMANCE_LEDGER, or create it with \`pnpm --filter api run ledger:create\`.`;
  }
}

function post(body: unknown, headers?: Record<string, string>): RequestInit {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  };
}

function hasCode(error: unknown, code: ErrorCode): boolean {
  return error instanceof AppException && error.error === code;
}

/** Postings when only `world` may go below zero, a Numscript otherwise. */
function toMovement({ postings, overdraft = [] }: NewLedgerTransaction) {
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
    ...Object.entries(metadata).map(([key, value]) => ({
      $match: { [`metadata[${key}]`]: value },
    })),
    ...(from ? [{ $gte: { timestamp: from.toISOString() } }] : []),
    ...(to ? [{ $lt: { timestamp: to.toISOString() } }] : []),
  ];
}

/** Formance also reads the filter from a GET body, which `fetch` cannot send. */
function toQueryParam(clauses: object[]): { query?: string } {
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
function isCursor(cursor: string): boolean {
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

function toBalances(volumes: FormanceVolumes): LedgerBalance[] {
  return Object.entries(volumes).map(([asset, { balance }]) => ({
    asset: asset as Asset,
    balance,
  }));
}

function toTransaction(transaction: FormanceTransaction): LedgerTransaction {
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
