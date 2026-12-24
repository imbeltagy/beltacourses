import 'dotenv/config';
import {
  FORMANCE_LEDGER,
  FORMANCE_TIMEOUT_MS,
  FORMANCE_URL,
} from '../src/ledger/formance.constants';
import { toLedgerUrl } from '../src/ledger/formance-request.util';

async function createLedger(): Promise<string> {
  if (!FORMANCE_URL || !FORMANCE_LEDGER) {
    throw new Error('FORMANCE_URL and FORMANCE_LEDGER are required');
  }
  const response = await fetch(toLedgerUrl(FORMANCE_URL, FORMANCE_LEDGER), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
    signal: AbortSignal.timeout(FORMANCE_TIMEOUT_MS),
  });
  if (response.ok) return `Created the ledger "${FORMANCE_LEDGER}".`;

  const body = await response.text();
  if (body.includes('LEDGER_ALREADY_EXISTS')) {
    return `The ledger "${FORMANCE_LEDGER}" already exists.`;
  }
  throw new Error(`Formance answered ${response.status}: ${body}`);
}

createLedger().then(
  (message) => process.stdout.write(`${message}\n`),
  (error: unknown) => {
    console.error('Could not create the ledger.', error);
    process.exitCode = 1;
  },
);
