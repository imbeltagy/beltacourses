import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { FormanceAdapter } from './formance.adapter';
import { FORMANCE_HEALTH_TIMEOUT_MS } from './formance.constants';
import {
  ACCOUNT_ADDRESS_PATTERN,
  Asset,
  MAX_IDENTIFIER_LENGTH,
  MAX_TRANSACTIONS,
  METADATA_KEY_PATTERN,
  RESERVED_METADATA_KEYS,
  REVERT_KEY_PREFIX,
} from './ledger.constants';
import type {
  LedgerAccount,
  LedgerAudit,
  LedgerList,
  LedgerListQuery,
  LedgerMetadata,
  LedgerPosting,
  LedgerTransaction,
  NewLedgerRevert,
  NewLedgerTransaction,
} from './ledger.types';

@Injectable()
export class LedgerService {
  constructor(private readonly formance: FormanceAdapter) {}

  async isAvailable(): Promise<boolean> {
    try {
      return await this.formance.ledgerExists(FORMANCE_HEALTH_TIMEOUT_MS);
    } catch {
      return false;
    }
  }

  async createTransactions(
    transactions: NewLedgerTransaction[],
  ): Promise<LedgerTransaction[]> {
    if (transactions.length === 0) throw invalid('no transactions');
    if (transactions.length > MAX_TRANSACTIONS) {
      throw invalid(`more than ${MAX_TRANSACTIONS} transactions`);
    }
    transactions.forEach(assertTransaction);

    return this.formance.createTransactions(
      transactions.map(({ reference, postings, overdraft, ...details }) => ({
        reference,
        postings,
        overdraft,
        metadata: withAudit(details),
      })),
    );
  }

  async revertTransaction(
    id: number,
    { force = false, ...details }: NewLedgerRevert,
  ): Promise<LedgerTransaction> {
    assertMetadata(details.metadata);
    assertAudit(details);
    return this.formance.revertTransaction(id, {
      force,
      metadata: withAudit(details),
    });
  }

  /** Adds the given keys and replaces those that exist. */
  async updateMetadata(
    id: number,
    metadata: LedgerMetadata,
  ): Promise<LedgerTransaction> {
    assertMetadata(metadata);
    await this.formance.updateMetadata(id, metadata);
    return this.getTransaction(id);
  }

  async getTransaction(id: number): Promise<LedgerTransaction> {
    const transaction = await this.formance.getTransaction(id);
    if (transaction.reverted_at === null) return transaction;
    const revertIds = await this.formance.findRevertIds([id]);
    return { ...transaction, reverted_by: revertIds.get(id) ?? null };
  }

  async listTransactions(query: LedgerListQuery): Promise<LedgerList> {
    const { page_size: _size, cursor: _cursor, ...filters } = query;
    if (filters.account !== undefined) assertAddress(filters.account);

    const { data, ...page } = await this.formance.listTransactions(query);
    const total = await this.formance.countTransactions(filters);
    return {
      data: await this.withRevertedBy(data),
      meta: { total, ...page },
    };
  }

  /** Has a balance for every asset, zero when it was never used. */
  async getAccount(address: string): Promise<LedgerAccount> {
    assertAddress(address);
    const balances = await this.formance.getBalances(address);
    return {
      address,
      balances: Object.values(Asset).map((asset) => ({
        asset,
        balance: balances.find((b) => b.asset === asset)?.balance ?? 0,
      })),
    };
  }

  private async withRevertedBy(
    transactions: LedgerTransaction[],
  ): Promise<LedgerTransaction[]> {
    const reverted = transactions.filter((t) => t.reverted_at !== null);
    if (reverted.length === 0) return transactions;

    const revertIds = await this.formance.findRevertIds(
      reverted.map((t) => t.id),
    );
    return transactions.map((t) => ({
      ...t,
      reverted_by: revertIds.get(t.id) ?? null,
    }));
  }
}

function invalid(message: string): AppException {
  return new AppException(ErrorCode.VALIDATION_FAILED, message);
}

function assertTransaction(transaction: NewLedgerTransaction): void {
  const { reference, postings, metadata, overdraft = [] } = transaction;
  if (!reference || reference.startsWith(REVERT_KEY_PREFIX)) {
    throw invalid(
      `reference must not be empty or start with "${REVERT_KEY_PREFIX}"`,
    );
  }
  if (reference.length > MAX_IDENTIFIER_LENGTH) {
    throw invalid('reference is too long');
  }
  assertText('reference', reference);
  if (postings.length === 0) throw invalid('no postings');
  postings.forEach(assertPosting);
  overdraft.forEach(assertAddress);
  assertMetadata(metadata);
  assertAudit(transaction);
}

function assertPosting(posting: LedgerPosting): void {
  assertAddress(posting.source);
  assertAddress(posting.destination);
  if (!Object.values(Asset).includes(posting.asset)) {
    throw invalid(`unknown asset "${posting.asset}"`);
  }
  if (!Number.isSafeInteger(posting.amount) || posting.amount <= 0) {
    throw invalid('amount must be a positive safe integer');
  }
}

function assertAddress(address: string): void {
  if (address.length > MAX_IDENTIFIER_LENGTH) {
    throw invalid('account address is too long');
  }
  if (!ACCOUNT_ADDRESS_PATTERN.test(address)) {
    throw invalid(`malformed account address "${address}"`);
  }
}

function assertMetadata(metadata: LedgerMetadata = {}): void {
  for (const [key, value] of Object.entries(metadata)) {
    if (RESERVED_METADATA_KEYS.includes(key)) {
      throw invalid(`metadata key "${key}" is reserved`);
    }
    if (!METADATA_KEY_PATTERN.test(key)) {
      throw invalid(`metadata key "${key}" must be in snake_case`);
    }
    if (typeof value !== 'string') {
      throw invalid(`metadata "${key}" must be a string`);
    }
    assertText(key, value);
  }
}

function assertAudit({ created_by = '', reason = '' }: LedgerAudit): void {
  assertText('created_by', created_by);
  assertText('reason', reason);
}

/** Postgres cannot save a NUL character, and Formance answers with a 500. */
function assertText(name: string, value: string): void {
  if (value.includes('\0')) {
    throw invalid(`${name} must not contain a NUL character`);
  }
}

function withAudit({
  metadata,
  created_by,
  reason,
}: LedgerAudit & { metadata?: LedgerMetadata }): LedgerMetadata {
  return {
    ...metadata,
    ...(created_by ? { created_by } : {}),
    ...(reason ? { reason } : {}),
  };
}
