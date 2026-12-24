import { Injectable } from '@nestjs/common';
import { LedgerService } from './ledger.service';
import type {
  LedgerAccount,
  LedgerList,
  LedgerListQuery,
  LedgerMetadata,
  LedgerTransaction,
  NewLedgerRevert,
  NewLedgerTransaction,
} from './ledger.types';

/** The only way into the ledger for other modules. */
@Injectable()
export class LedgerFacade {
  constructor(private readonly ledger: LedgerService) {}

  isAvailable(): Promise<boolean> {
    return this.ledger.isAvailable();
  }

  /** All or nothing. Safe to repeat with exactly the same data. */
  createTransactions(
    transactions: NewLedgerTransaction[],
  ): Promise<LedgerTransaction[]> {
    return this.ledger.createTransactions(transactions);
  }

  /** Safe to repeat with exactly the same data. */
  revertTransaction(
    id: number,
    revert: NewLedgerRevert,
  ): Promise<LedgerTransaction> {
    return this.ledger.revertTransaction(id, revert);
  }

  updateMetadata(
    id: number,
    metadata: LedgerMetadata,
  ): Promise<LedgerTransaction> {
    return this.ledger.updateMetadata(id, metadata);
  }

  getTransaction(id: number): Promise<LedgerTransaction> {
    return this.ledger.getTransaction(id);
  }

  /**
   * A cursor works only with the filters of its own list. To show users their own
   * wallet, always set `account` here and never take it from the request.
   */
  listTransactions(query: LedgerListQuery): Promise<LedgerList> {
    return this.ledger.listTransactions(query);
  }

  getAccount(address: string): Promise<LedgerAccount> {
    return this.ledger.getAccount(address);
  }
}
