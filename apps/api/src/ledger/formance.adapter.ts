import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import {
  CANCELED_TEXT,
  FORMANCE_LEDGER,
  FORMANCE_TIMEOUT_MS,
  FORMANCE_URL,
  IDEMPOTENCY_CONFLICT_TEXT,
  REVERTS_KEY,
} from './formance.constants';
import type {
  FormanceBulkResult,
  FormanceCursor,
  FormanceErrorBody,
  FormanceTransaction,
  FormanceVolumes,
} from './formance.types';
import {
  isCursorOf,
  toLedgerUrl,
  toMovement,
  toQueryParam,
} from './formance-request.util';
import { toBalances, toTransaction } from './formance-response.util';
import { REVERT_KEY_PREFIX } from './ledger.constants';
import type {
  LedgerBalance,
  LedgerFilters,
  LedgerListQuery,
  LedgerMetadata,
  LedgerPage,
  LedgerTransaction,
  NewLedgerTransaction,
} from './ledger.types';
import { WriteQueue } from './write-queue';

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
    this.ledgerUrl = toLedgerUrl(FORMANCE_URL, FORMANCE_LEDGER);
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

  async ledgerExists(timeoutMs = FORMANCE_TIMEOUT_MS): Promise<boolean> {
    const { status, body } = await this.send('', {
      signal: AbortSignal.timeout(timeoutMs),
    });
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
    if (cursor !== undefined && !isCursorOf(filters, cursor)) {
      throw new AppException(
        ErrorCode.VALIDATION_FAILED,
        'malformed cursor, or one of a list with other filters',
      );
    }
    const page = await this.findPage(
      cursor === undefined
        ? {
            pageSize: String(page_size),
            expand: 'volumes',
            ...toQueryParam(filters),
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
    const params = new URLSearchParams(toQueryParam(filters));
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
        signal: AbortSignal.timeout(FORMANCE_TIMEOUT_MS),
        ...init,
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
      (result) => result.errorCode && result.errorDescription !== CANCELED_TEXT,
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
          description.includes(IDEMPOTENCY_CONFLICT_TEXT)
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
