/**
 * Moves the files from the API's database into the upload service's own. Run it once, with
 * every app stopped, after the upload service is migrated and before the API is: the API's
 * migration refuses to drop `files` without the marker this leaves. Safe to run again.
 */
import { config } from 'dotenv';
import { resolve } from 'node:path';
import { Client } from 'pg';

config({ path: resolve(__dirname, '../.env'), quiet: true });
// The same value `db:deploy` of the API's database reads.
config({
  path: resolve(__dirname, '../../../packages/database/.env'),
  quiet: true,
});

const PAGE_SIZE = 500;

const COLUMNS = [
  'id',
  'key',
  'visibility',
  'url',
  'name',
  'size',
  'mime_type',
  'bucket',
  'uploaded_by',
  'created_at',
  'linked_at',
  'deleted_at',
  'purge_claimed_at',
];
// As text, so that no time zone touches the dates on the way.
const AS_TEXT = new Set([
  'visibility',
  'created_at',
  'linked_at',
  'deleted_at',
  'purge_claimed_at',
]);

type Row = Record<string, string | number | null>;

function report(line: string): void {
  process.stdout.write(`${line}\n`);
}

async function connect(name: string): Promise<Client> {
  const url = process.env[name];
  if (!url) throw new Error(`${name} is not set`);
  const client = new Client({ connectionString: url });
  await client.connect();
  const schema = new URL(url).searchParams.get('schema') ?? 'public';
  await client.query(`SET search_path TO ${client.escapeIdentifier(schema)}`);
  return client;
}

async function placeOf(client: Client): Promise<string> {
  const { rows } = await client.query<{ place: string }>(
    `SELECT concat_ws('/', inet_server_addr(), inet_server_port(), current_database(), current_schema()) AS place`,
  );
  return rows[0]?.place ?? '';
}

async function exists(client: Client, table: string): Promise<boolean> {
  const { rows } = await client.query<{ found: boolean }>(
    'SELECT to_regclass($1) IS NOT NULL AS found',
    [table],
  );
  return rows[0]?.found === true;
}

async function hasColumn(
  client: Client,
  table: string,
  column: string,
): Promise<boolean> {
  const { rowCount } = await client.query(
    `SELECT 1 FROM information_schema.columns
     WHERE table_schema = current_schema() AND table_name = $1 AND column_name = $2`,
    [table, column],
  );
  return rowCount === 1;
}

async function copy(from: Client, to: Client): Promise<number> {
  const select = COLUMNS.map((c) => (AS_TEXT.has(c) ? `${c}::text` : c));
  const values = COLUMNS.map((c, i) => {
    const value = '$' + String(i + 1);
    return c === 'visibility' ? `${value}::"FileVisibility"` : value;
  });
  const update = COLUMNS.slice(1).map((c) => `${c} = EXCLUDED.${c}`);
  const insert = `INSERT INTO files (${COLUMNS.join(', ')}) VALUES (${values.join(', ')})
    ON CONFLICT (id) DO UPDATE SET ${update.join(', ')}`;

  let copied = 0;
  let after = '';
  for (;;) {
    const { rows } = await from.query<Row>(
      `SELECT ${select.join(', ')} FROM files WHERE id > $1 ORDER BY id LIMIT ${PAGE_SIZE}`,
      [after],
    );
    if (rows.length === 0) return copied;

    await to.query('BEGIN');
    for (const row of rows) {
      await to.query(
        insert,
        COLUMNS.map((c) => row[c]),
      );
    }
    await to.query('COMMIT');

    copied += rows.length;
    after = String(rows.at(-1)?.id);
  }
}

async function main(): Promise<void> {
  const from = await connect('DATABASE_URL');
  const to = await connect('UPLOADS_DATABASE_URL');
  try {
    if ((await placeOf(from)) === (await placeOf(to))) {
      throw new Error(
        'UPLOADS_DATABASE_URL is the same place as DATABASE_URL: give it another database or `schema`.',
      );
    }
    if (!(await exists(from, 'files'))) {
      report('The API database has no `files` table: nothing to copy.');
      return;
    }
    if (!(await hasColumn(from, 'files', 'purge_claimed_at'))) {
      throw new Error(
        'The API database misses migrations from before this move: run `pnpm --filter @repo/db run db:deploy`. It applies them, stops at the move and says what to run next.',
      );
    }
    if (!(await exists(to, 'files'))) {
      throw new Error(
        'The upload service database is not migrated: run `pnpm --filter uploads run db:deploy` first.',
      );
    }

    // Taken before reading: the migration refuses files that changed after it.
    const { rows } = await from.query<{ now: string }>(
      `SELECT (now() AT TIME ZONE 'utc')::text AS now`,
    );
    const copied = await copy(from, to);

    await from.query(
      'CREATE TABLE IF NOT EXISTS files_copied (copied_at timestamp(3) NOT NULL)',
    );
    await from.query('DELETE FROM files_copied');
    await from.query('INSERT INTO files_copied VALUES ($1)', [rows[0]?.now]);
    report(`Copied ${copied} file(s).`);
  } finally {
    await Promise.all([from.end(), to.end()]);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
