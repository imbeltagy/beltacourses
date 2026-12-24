/* eslint-disable @typescript-eslint/no-require-imports --
 * loadAdapter() re-requires the adapter so its constants re-read process.env. */
import * as nestCommon from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { FormanceAdapter as FormanceAdapterClass } from '../../src/ledger/formance.adapter';
import { Asset } from '../../src/ledger/ledger.constants';
import type { NewLedgerTransaction } from '../../src/ledger/ledger.types';

const BASE = 'http://formance.test/v2/main';
const REVERTS_KEY = 'com.formance.spec/state/reverts';

const saved = (overrides: object = {}) => ({
  id: 7,
  reference: 'BC-1',
  postings: [
    { source: 'world', destination: 'users:1', asset: 'USD/2', amount: 500 },
  ],
  metadata: { type: 'sale', created_by: 'admin-1', reason: 'Fix' },
  timestamp: '2026-12-01T10:00:00.123456Z',
  reverted: false,
  postCommitVolumes: {
    world: { 'USD/2': { input: 0, output: 500, balance: -500 } },
    'users:1': { 'USD/2': { input: 500, output: 0, balance: 500 } },
  },
  ...overrides,
});

const transaction = (
  overrides: Partial<NewLedgerTransaction> = {},
): NewLedgerTransaction => ({
  reference: 'BC-1',
  postings: [
    { source: 'world', destination: 'users:1', asset: Asset.USD, amount: 500 },
  ],
  metadata: { type: 'sale' },
  ...overrides,
});

const cursorOf = (value: unknown) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

const error = (errorCode: string, errorMessage = '') => ({
  errorCode,
  errorMessage,
});
const failure = (errorCode: string, errorDescription = '') => ({
  errorCode,
  errorDescription,
  responseType: 'ERROR',
});

function loadAdapter(env: Record<string, string>): typeof FormanceAdapterClass {
  delete process.env.FORMANCE_URL;
  delete process.env.FORMANCE_LEDGER;
  Object.assign(process.env, env);

  let Adapter!: typeof FormanceAdapterClass;
  jest.isolateModules(() => {
    // The same AppException and Logger classes that the specs use.
    jest.doMock('@nestjs/common', () => nestCommon);
    jest.doMock('@repo/backend/errors', () => ({ AppException, ErrorCode }));
    Adapter = (
      require('../../src/ledger/formance.adapter') as typeof import('../../src/ledger/formance.adapter')
    ).FormanceAdapter;
  });
  return Adapter;
}

describe('FormanceAdapter', () => {
  const originalEnv = { ...process.env };
  let fetchMock: jest.SpyInstance;
  let adapter: FormanceAdapterClass;

  const respond = (
    status: number,
    body?: unknown,
    headers?: Record<string, string>,
  ) =>
    fetchMock.mockResolvedValueOnce(
      new Response(body === undefined ? null : JSON.stringify(body), {
        status,
        headers,
      }),
    );
  const call = (index: number) => {
    const [url, init] = fetchMock.mock.calls[index] as [string, RequestInit];
    return {
      url: new URL(url),
      init,
      body: init?.body ? (JSON.parse(init.body as string) as unknown) : null,
    };
  };

  beforeEach(() => {
    jest.spyOn(nestCommon.Logger.prototype, 'error').mockImplementation();
    jest.spyOn(nestCommon.Logger.prototype, 'warn').mockImplementation();
    fetchMock = jest.spyOn(globalThis, 'fetch');
    adapter = new (loadAdapter({
      FORMANCE_URL: 'http://formance.test/',
      FORMANCE_LEDGER: 'main',
    }))();
  });

  afterEach(() => jest.restoreAllMocks());
  afterAll(() => {
    process.env = originalEnv;
  });

  it('names every missing variable', () => {
    const Adapter = loadAdapter({});
    expect(() => new Adapter()).toThrow(
      'missing required environment variables: FORMANCE_URL, FORMANCE_LEDGER',
    );
  });

  describe('at the start', () => {
    it('accepts an existing ledger', async () => {
      respond(200, { name: 'main' });
      await expect(adapter.onModuleInit()).resolves.toBeUndefined();
      expect(call(0).url.href).toBe(BASE);
    });

    it('throws when the ledger is missing and does not create it', async () => {
      respond(404, error('NOT_FOUND'));
      await expect(adapter.onModuleInit()).rejects.toThrow(
        'The ledger "main" does not exist',
      );
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(call(0).init.method).toBeUndefined();
    });

    it('stops waiting for a frozen Formance after the given time', async () => {
      fetchMock.mockImplementation(
        (_, { signal }: RequestInit) =>
          new Promise((_, reject) =>
            signal!.addEventListener('abort', () =>
              reject(signal!.reason as Error),
            ),
          ),
      );
      const start = Date.now();
      await expect(adapter.ledgerExists(50)).rejects.toMatchObject({
        error: ErrorCode.LEDGER_UNAVAILABLE,
      });
      expect(Date.now() - start).toBeLessThan(1000);
    });

    it('starts when Formance is unreachable, and checks before the first call', async () => {
      fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
      await expect(adapter.onModuleInit()).resolves.toBeUndefined();

      respond(404, error('NOT_FOUND'));
      await expect(adapter.getTransaction(7)).rejects.toMatchObject({
        error: ErrorCode.LEDGER_UNAVAILABLE,
      });

      respond(200, {});
      respond(200, { data: saved() });
      await adapter.getTransaction(7);
      respond(200, { data: saved() });
      await adapter.getTransaction(7);

      expect(fetchMock.mock.calls.map(([url]) => url as string)).toEqual([
        BASE,
        BASE,
        BASE,
        `${BASE}/transactions/7?expand=volumes`,
        `${BASE}/transactions/7?expand=volumes`,
      ]);
    });
  });

  describe('with a confirmed ledger', () => {
    beforeEach(async () => {
      respond(200, {});
      await adapter.ledgerExists();
      fetchMock.mockClear();
    });

    describe('errors', () => {
      it.each<[string, () => void]>([
        [
          'a network error',
          () => fetchMock.mockRejectedValueOnce(new TypeError('fetch failed')),
        ],
        [
          'a timeout',
          () =>
            fetchMock.mockRejectedValueOnce(
              new DOMException('timed out', 'TimeoutError'),
            ),
        ],
        ['a 5xx', () => respond(503, error('INTERNAL'))],
        [
          'an unreadable body',
          () => fetchMock.mockResolvedValueOnce(new Response('<html>')),
        ],
        ['an error without a code', () => respond(401, {})],
        ['a removed ledger', () => respond(404, error('LEDGER_NOT_FOUND'))],
      ])('%s means unavailable', async (_, arrange) => {
        arrange();
        await expect(adapter.getTransaction(7)).rejects.toMatchObject({
          error: ErrorCode.LEDGER_UNAVAILABLE,
        });
      });

      it('gives every request a timeout', async () => {
        respond(200, { data: saved() });
        await adapter.getTransaction(7);
        expect(call(0).init.signal).toBeInstanceOf(AbortSignal);
      });

      it('reports an unknown transaction', async () => {
        respond(404, error('NOT_FOUND'));
        await expect(adapter.getTransaction(9)).rejects.toMatchObject({
          error: ErrorCode.LEDGER_TRANSACTION_NOT_FOUND,
        });
      });

      it('does not hide a refusal it does not know', async () => {
        respond(400, error('COMPILATION_FAILED', 'line 1'));
        await expect(adapter.getTransaction(9)).rejects.toThrow(
          'COMPILATION_FAILED line 1',
        );
      });
    });

    describe('createTransactions', () => {
      it('sends one atomic bulk with the reference as the idempotency key', async () => {
        respond(200, { data: [{ data: saved() }, { data: saved({ id: 8 }) }] });

        const created = await adapter.createTransactions([
          transaction(),
          transaction({ reference: 'BC-2', metadata: undefined }),
        ]);

        expect(call(0).url.href).toBe(`${BASE}/_bulk?atomic=true`);
        expect(call(0).body).toEqual([
          {
            action: 'CREATE_TRANSACTION',
            ik: 'BC-1',
            data: {
              reference: 'BC-1',
              postings: transaction().postings,
              metadata: { type: 'sale' },
            },
          },
          {
            action: 'CREATE_TRANSACTION',
            ik: 'BC-2',
            data: {
              reference: 'BC-2',
              postings: transaction().postings,
              metadata: {},
            },
          },
        ]);
        expect(created.map((t) => t.id)).toEqual([7, 8]);
        expect(created[0]).toEqual({
          id: 7,
          reference: 'BC-1',
          postings: transaction().postings,
          metadata: { type: 'sale' },
          created_at: new Date('2026-12-01T10:00:00.123Z'),
          created_by: 'admin-1',
          reason: 'Fix',
          reverts: null,
          reverted_by: null,
          reverted_at: null,
          balances_after: [
            { account: 'world', asset: Asset.USD, balance: -500 },
            { account: 'users:1', asset: Asset.USD, balance: 500 },
          ],
        });
      });

      it('lets only world and the listed sources go below zero', async () => {
        respond(200, { data: [{ data: saved() }] });
        const posting = (source: string, amount: number) => ({
          source,
          destination: 'users:9',
          asset: Asset.USD,
          amount,
        });

        await adapter.createTransactions([
          transaction({
            postings: [
              posting('world', 1),
              posting('users:1', 2),
              posting('users:2', 3),
            ],
            overdraft: ['users:1'],
          }),
        ]);

        const [{ data }] = call(0).body as [
          { data: { postings?: unknown; script: Record<string, unknown> } },
        ];
        expect(data.postings).toBeUndefined();
        expect(data.script.vars).toEqual({
          source0: 'world',
          destination0: 'users:9',
          amount0: 'USD/2 1',
          source1: 'users:1',
          destination1: 'users:9',
          amount1: 'USD/2 2',
          source2: 'users:2',
          destination2: 'users:9',
          amount2: 'USD/2 3',
        });
        const plain = data.script.plain as string;
        expect(plain.match(/source = .*/g)).toEqual([
          'source = $source0 allowing unbounded overdraft',
          'source = $source1 allowing unbounded overdraft',
          'source = $source2',
        ]);
        expect(plain).not.toContain('users');
      });

      it.each([
        [failure('INSUFFICIENT_FUND'), ErrorCode.LEDGER_INSUFFICIENT_FUNDS],
        [
          failure('VALIDATION', "invalid idempotency hash when using 'BC-1'"),
          ErrorCode.LEDGER_REFERENCE_CONFLICT,
        ],
        [failure('CONFLICT'), ErrorCode.LEDGER_REFERENCE_CONFLICT],
        [failure('VALIDATION', 'bad input'), ErrorCode.VALIDATION_FAILED],
        [failure('INTERNAL', 'deadlock'), ErrorCode.LEDGER_UNAVAILABLE],
      ])(
        'reports the transaction that failed: %j',
        async (failed, expected) => {
          fetchMock.mockImplementation(() =>
            Promise.resolve(
              new Response(
                JSON.stringify({
                  data: [
                    { data: saved(), responseType: 'CREATE_TRANSACTION' },
                    failed,
                    failure('INTERNAL', 'context canceled'),
                  ],
                }),
                { status: 400 },
              ),
            ),
          );
          await expect(
            adapter.createTransactions([transaction()]),
          ).rejects.toMatchObject({ error: expected });
        },
      );

      it('returns the first result when the same request ran at the same time', async () => {
        respond(400, { data: [failure('CONFLICT', 'duplicate reference')] });
        respond(200, { data: [{ data: saved() }] });

        await expect(
          adapter.createTransactions([transaction()]),
        ).resolves.toHaveLength(1);
        expect(call(1).body).toEqual(call(0).body);
      });
    });

    describe('revertTransaction', () => {
      it('sends the key of the revert and returns the new transaction', async () => {
        respond(201, {
          data: saved({
            id: 8,
            reference: undefined,
            metadata: { type: 'refund', [REVERTS_KEY]: '7' },
          }),
        });

        const revert = await adapter.revertTransaction(7, {
          force: true,
          metadata: { type: 'refund' },
        });

        expect(call(0).url.href).toBe(
          `${BASE}/transactions/7/revert?force=true`,
        );
        expect(call(0).init.headers).toMatchObject({
          'Idempotency-Key': 'revert:7',
        });
        expect(call(0).body).toEqual({ metadata: { type: 'refund' } });
        expect(revert).toMatchObject({
          id: 8,
          reference: null,
          reverts: 7,
          metadata: { type: 'refund' },
        });
      });

      it.each([
        error('ALREADY_REVERT'),
        error('VALIDATION', "invalid idempotency hash when using 'revert:7'"),
      ])('a second revert is refused: %j', async (body) => {
        respond(400, body);
        respond(400, body);
        await expect(
          adapter.revertTransaction(7, { force: false, metadata: {} }),
        ).rejects.toMatchObject({ error: ErrorCode.LEDGER_ALREADY_REVERTED });
      });
    });

    it('sends writes one at a time while reads go through', async () => {
      let finishFirst!: (response: Response) => void;
      fetchMock.mockReturnValueOnce(
        new Promise<Response>((resolve) => (finishFirst = resolve)),
      );
      const first = adapter.updateMetadata(1, {});
      const second = adapter.updateMetadata(2, {});
      await new Promise(setImmediate);
      const pathsSent = () =>
        fetchMock.mock.calls.map(([url]) => new URL(url as string).pathname);

      respond(200, { data: saved() });
      await adapter.getTransaction(3);
      expect(pathsSent()).toEqual([
        '/v2/main/transactions/1/metadata',
        '/v2/main/transactions/3',
      ]);

      respond(204);
      finishFirst(new Response(null, { status: 204 }));
      await Promise.all([first, second]);
      expect(pathsSent()[2]).toBe('/v2/main/transactions/2/metadata');
    });

    it('updateMetadata accepts an empty answer', async () => {
      respond(204);
      await adapter.updateMetadata(7, { course_id: '1' });
      expect(call(0).url.pathname).toBe('/v2/main/transactions/7/metadata');
      expect(call(0).init.method).toBe('POST');
      expect(call(0).body).toEqual({ course_id: '1' });
    });

    describe('listTransactions', () => {
      const real = {
        column: 'id',
        order: 1,
        pageSize: 25,
        filters: {
          pit: null,
          oot: null,
          qb: { $and: [{ $match: { account: 'users:1' } }] },
          expand: ['volumes'],
          opts: null,
        },
        bottom: 9,
        paginationID: 3,
        reverse: false,
      };
      const cursor = cursorOf(real);

      it('sends the filters in the query', async () => {
        respond(200, {
          cursor: { pageSize: 25, next: cursor, data: [saved()] },
        });

        const page = await adapter.listTransactions({
          page_size: 25,
          account: 'users:1',
          reference: 'BC-1',
          metadata: { type: 'sale' },
          from: new Date('2026-12-01'),
          to: new Date('2027-01-01'),
        });

        const { searchParams } = call(0).url;
        expect(searchParams.get('pageSize')).toBe('25');
        expect(searchParams.get('expand')).toBe('volumes');
        expect(JSON.parse(searchParams.get('query')!)).toEqual({
          $and: [
            { $match: { account: 'users:1' } },
            { $match: { reference: 'BC-1' } },
            { $match: { 'metadata[type]': 'sale' } },
            { $gte: { timestamp: '2026-12-01T00:00:00.000Z' } },
            { $lt: { timestamp: '2027-01-01T00:00:00.000Z' } },
          ],
        });
        expect(page).toMatchObject({
          page_size: 25,
          next: cursor,
          previous: null,
        });
        expect(page.data).toHaveLength(1);
      });

      it('sends a cursor alone', async () => {
        respond(200, { cursor: { pageSize: 25, data: [] } });
        await adapter.listTransactions({
          page_size: 10,
          account: 'users:1',
          cursor,
        });
        expect([...call(0).url.searchParams]).toEqual([['cursor', cursor]]);
      });

      it.each([
        'garbage',
        cursorOf(null),
        cursorOf({}),
        cursorOf({ ...real, column: 'id; drop' }),
        cursorOf({ ...real, Column: 'drop' }),
        cursorOf({ ...real, offset: 0 }),
        cursorOf({ ...real, order: 7 }),
        cursorOf({ ...real, pageSize: 1000 }),
        cursorOf({ ...real, bottom: null }),
        cursorOf({ ...real, paginationID: 0 }),
        cursorOf({ ...real, paginationID: '3' }),
        cursorOf({ ...real, reverse: null }),
        cursorOf({ ...real, filters: null }),
        cursorOf({ ...real, filters: { ...real.filters, qb: null } }),
        cursorOf({ ...real, filters: { ...real.filters, expand: null } }),
      ])('refuses the cursor %s', async (malformed) => {
        await expect(
          adapter.listTransactions({
            page_size: 25,
            account: 'users:1',
            cursor: malformed,
          }),
        ).rejects.toMatchObject({ error: ErrorCode.VALIDATION_FAILED });
        expect(fetchMock).not.toHaveBeenCalled();
      });
    });

    it('countTransactions reads the header of a HEAD request', async () => {
      respond(204, undefined, { Count: '42' });
      await expect(
        adapter.countTransactions({ reference: 'BC-1' }),
      ).resolves.toBe(42);
      expect(call(0).init.method).toBe('HEAD');
      expect(call(0).url.searchParams.get('query')).toContain('BC-1');
    });

    it('findRevertIds asks once for all of them', async () => {
      respond(200, {
        cursor: {
          pageSize: 2,
          data: [
            saved({ id: 9, metadata: { [REVERTS_KEY]: '2' } }),
            saved({ id: 8, metadata: { [REVERTS_KEY]: '1' } }),
          ],
        },
      });

      await expect(adapter.findRevertIds([1, 2])).resolves.toEqual(
        new Map([
          [1, 8],
          [2, 9],
        ]),
      );
      expect(call(0).url.searchParams.get('pageSize')).toBe('2');
      expect(JSON.parse(call(0).url.searchParams.get('query')!)).toEqual({
        $or: [
          { $match: { [`metadata[${REVERTS_KEY}]`]: '1' } },
          { $match: { [`metadata[${REVERTS_KEY}]`]: '2' } },
        ],
      });
    });

    describe('getBalances', () => {
      it('returns the balance in each asset', async () => {
        respond(200, {
          data: {
            volumes: { 'USD/2': { input: 5, output: 7, balance: -2 } },
          },
        });
        await expect(adapter.getBalances('users:1')).resolves.toEqual([
          { asset: Asset.USD, balance: -2 },
        ]);
      });

      it('is empty for an account that was never used', async () => {
        respond(404, error('NOT_FOUND'));
        await expect(adapter.getBalances('users:1')).resolves.toEqual([]);
      });
    });
  });
});
