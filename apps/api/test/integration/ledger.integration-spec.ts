import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ErrorCode } from '@repo/backend/errors';
import { RedisService } from '@repo/backend/redis';
import { IamPrismaService } from '../../src/iam/prisma/iam-prisma.service';
import { Role } from '../../src/iam/prisma/generated/enums';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../../src/app.module';
import { PasswordService } from '../../src/iam/modules/auth/password.service';
import type { LedgerTransactionResponseDto } from '../../src/ledger/dto/response/ledger-transaction.dto';
import type { ListLedgerTransactionsResponseDto } from '../../src/ledger/dto/response/list-ledger-transactions.dto';
import {
  FORMANCE_LEDGER,
  FORMANCE_URL,
} from '../../src/ledger/formance.constants';
import { Asset } from '../../src/ledger/ledger.constants';
import { LedgerFacade } from '../../src/ledger/ledger.facade';
import type {
  LedgerPosting,
  NewLedgerTransaction,
} from '../../src/ledger/ledger.types';
import { errorWith } from '../helpers/error-with';

// Every run gets its own ledger, so its ids and totals are its own.
jest.mock('../../src/ledger/formance.constants', () => ({
  ...jest.requireActual<object>('../../src/ledger/formance.constants'),
  FORMANCE_LEDGER: `test-${Date.now()}`,
}));

/** A dedicated Redis DB index — never the default one BullMQ/dev use. */
const TEST_REDIS_DB = 15;

const move = (
  source: string,
  destination: string,
  amount: number,
): LedgerPosting => ({ source, destination, asset: Asset.USD, amount });

describe('Ledger (integration)', () => {
  let app: INestApplication<App>;
  let prisma: IamPrismaService;
  let redis: RedisService;
  let ledger: LedgerFacade;

  const password = 'correcthorsebattery';
  const run = randomUUID();
  const emailOf = (name: string) => `${name}-${run}@ledger.integration.test`;

  let groupId: string;
  let superAdmin: { id: string; token: string };
  let reader: { id: string; token: string };
  let student: { id: string; token: string };

  const account = () => `users:${randomUUID()}:wallet`;
  const transaction = (
    postings: LedgerPosting[],
    overrides: Partial<NewLedgerTransaction> = {},
  ): NewLedgerTransaction => ({
    reference: randomUUID(),
    postings,
    ...overrides,
  });
  const create = async (
    postings: LedgerPosting[],
    overrides?: Partial<NewLedgerTransaction>,
  ) =>
    (await ledger.createTransactions([transaction(postings, overrides)]))[0]!;
  const balanceOf = async (address: string) =>
    (await ledger.getAccount(address)).balances[0]!.balance;

  beforeAll(async () => {
    const created = await fetch(`${FORMANCE_URL}/v2/${FORMANCE_LEDGER}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (!created.ok) throw new Error(await created.text());

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();

    prisma = moduleFixture.get(IamPrismaService);
    redis = moduleFixture.get(RedisService);
    ledger = moduleFixture.get(LedgerFacade);
    await redis.client.select(TEST_REDIS_DB);
    await redis.client.flushdb();

    const group = await prisma.client.group.create({
      data: {
        name: `Ledger readers ${run}`,
        permissions: { create: [{ permission: 'ledger:read' }] },
      },
    });
    groupId = group.id;
    superAdmin = await signIn('super-admin', Role.super_admin);
    reader = await signIn('reader', Role.admin, groupId);
    student = await signIn('student', Role.student);
  });

  afterAll(async () => {
    await prisma.client.user.deleteMany({
      where: { email: { endsWith: `${run}@ledger.integration.test` } },
    });
    await prisma.client.groupPermission.deleteMany({
      where: { group_id: groupId },
    });
    await prisma.client.group.deleteMany({ where: { id: groupId } });
    await redis.client.flushdb();
    await app.close();
  });

  async function signIn(name: string, role: Role, group_id?: string) {
    const user = await prisma.client.user.create({
      data: {
        email: emailOf(name),
        hashed_password: await app.get(PasswordService).hash(password),
        name,
        role,
        group_id,
        confirmed: true,
      },
    });
    const path =
      role === Role.student ? '/auth/login' : '/auth/moderators/login';
    const response = await request(app.getHttpServer())
      .post(path)
      .send({ email: user.email, password })
      .expect(200);
    const { access_token } = response.body as { access_token: string };
    return { id: user.id, token: access_token };
  }

  const http = (
    method: 'get' | 'post' | 'patch',
    path: string,
    { token }: { token: string } = superAdmin,
  ) =>
    request(app.getHttpServer())
      [method](path)
      .set('Authorization', `Bearer ${token}`);

  describe('creating', () => {
    it('saves none of a list that fails halfway', async () => {
      const [wallet, other] = [account(), account()];
      const first = transaction([move('world', wallet, 100)]);

      await expect(
        ledger.createTransactions([
          first,
          transaction([move(wallet, other, 101)]),
          transaction([move('world', other, 1)]),
        ]),
      ).rejects.toThrow(errorWith(ErrorCode.LEDGER_INSUFFICIENT_FUNDS));

      expect(await balanceOf(wallet)).toBe(0);
      expect(await balanceOf(other)).toBe(0);
      // The reference of the first one was not used up either.
      await ledger.createTransactions([first]);
      expect(await balanceOf(wallet)).toBe(100);
    });

    it('returns the first result of a repeated request', async () => {
      const wallet = account();
      const deposit = transaction([move('world', wallet, 100)], {
        metadata: { type: 'deposit' },
      });

      const first = await ledger.createTransactions([deposit]);
      const second = await ledger.createTransactions([deposit]);

      expect(second).toEqual(first);
      expect(await balanceOf(wallet)).toBe(100);
    });

    it('accepts the same request many times at once', async () => {
      const wallet = account();
      const deposit = transaction([move('world', wallet, 100)]);

      const results = await Promise.all(
        Array.from({ length: 8 }, () => ledger.createTransactions([deposit])),
      );

      expect(new Set(results.map(([t]) => t!.id)).size).toBe(1);
      expect(await balanceOf(wallet)).toBe(100);
    });

    it('refuses an old reference with other data', async () => {
      const wallet = account();
      const deposit = transaction([move('world', wallet, 100)]);
      await ledger.createTransactions([deposit]);

      await expect(
        ledger.createTransactions([
          { ...deposit, postings: [move('world', wallet, 200)] },
        ]),
      ).rejects.toThrow(errorWith(ErrorCode.LEDGER_REFERENCE_CONFLICT));
      await expect(
        ledger.createTransactions([{ ...deposit, metadata: { type: 'x' } }]),
      ).rejects.toThrow(errorWith(ErrorCode.LEDGER_REFERENCE_CONFLICT));
      expect(await balanceOf(wallet)).toBe(100);
    });

    it('lets only the listed sources go below zero', async () => {
      const [seller, buyer, platform] = [account(), account(), account()];
      const postings = [move(seller, platform, 30), move(buyer, platform, 20)];

      await expect(create(postings)).rejects.toThrow(
        errorWith(ErrorCode.LEDGER_INSUFFICIENT_FUNDS),
      );
      await expect(create(postings, { overdraft: [seller] })).rejects.toThrow(
        errorWith(ErrorCode.LEDGER_INSUFFICIENT_FUNDS),
      );

      await create([move('world', buyer, 20), ...postings], {
        overdraft: [seller],
      });
      expect(await balanceOf(seller)).toBe(-30);
      expect(await balanceOf(buyer)).toBe(0);
      expect(await balanceOf(platform)).toBe(50);
    });
  });

  it('takes refunds and purchases of the same accounts at the same moment', async () => {
    const [platform, teacher] = [account(), account()];
    const purchase = (student: string) => [
      transaction([move('world', student, 100)]),
      transaction([move(student, platform, 20), move(student, teacher, 80)]),
    ];
    const students = Array.from({ length: 5 }, account);
    const sales: number[] = [];
    for (const student of students) {
      const [, sale] = await ledger.createTransactions(purchase(student));
      sales.push(sale!.id);
    }
    const buyers = Array.from({ length: 10 }, account);

    await Promise.all(
      buyers.flatMap((buyer, i) => [
        ledger.createTransactions(purchase(buyer)),
        ...(i < sales.length
          ? [ledger.revertTransaction(sales[i]!, { force: true })]
          : []),
      ]),
    );

    expect(await balanceOf(platform)).toBe(200);
    expect(await balanceOf(teacher)).toBe(800);
    for (const student of students) expect(await balanceOf(student)).toBe(100);
    for (const buyer of buyers) expect(await balanceOf(buyer)).toBe(0);
  });

  it('refuses what Formance would answer with an error of its own', async () => {
    const deposit = await create([move('world', account(), 1)]);
    const invalid = errorWith(ErrorCode.VALIDATION_FAILED);
    const many = Array.from({ length: 101 }, () =>
      transaction([move('world', account(), 1)]),
    );

    await expect(ledger.createTransactions(many)).rejects.toThrow(invalid);
    await expect(
      create([move('world', account(), 1)], { reference: 'x'.repeat(256) }),
    ).rejects.toThrow(invalid);
    await expect(
      ledger.revertTransaction(deposit.id, { reason: '\u0000' }),
    ).rejects.toThrow(invalid);
    await expect(
      ledger.updateMetadata(deposit.id, { type: '\u0000' }),
    ).rejects.toThrow(invalid);
    await expect(
      ledger.createTransactions(many.slice(0, 100)),
    ).resolves.toHaveLength(100);
  });

  describe('reverting', () => {
    const spend = async () => {
      const [wallet, seller, outside] = [account(), account(), account()];
      await create([move('world', wallet, 100)]);
      const sale = await create([move(wallet, seller, 100)]);
      await create([move(seller, outside, 60)]);
      return { wallet, seller, sale };
    };

    it('needs force when the money is gone', async () => {
      const { wallet, seller, sale } = await spend();

      await expect(ledger.revertTransaction(sale.id, {})).rejects.toThrow(
        errorWith(ErrorCode.LEDGER_INSUFFICIENT_FUNDS),
      );

      const revert = await ledger.revertTransaction(sale.id, {
        force: true,
        metadata: { type: 'refund' },
      });
      expect(revert).toMatchObject({
        reverts: sale.id,
        reference: null,
        metadata: { type: 'refund' },
        postings: [move(seller, wallet, 100)],
      });
      expect(await balanceOf(seller)).toBe(-60);
      expect(await balanceOf(wallet)).toBe(100);

      const original = await ledger.getTransaction(sale.id);
      expect(original.reverted_by).toBe(revert.id);
      expect(original.reverted_at).toBeInstanceOf(Date);
    });

    it('returns the first result when repeated, and refuses a second revert', async () => {
      const wallet = account();
      const deposit = await create([move('world', wallet, 100)]);

      const repeated = await Promise.all(
        [1, 2, 3].map(() =>
          ledger.revertTransaction(deposit.id, { reason: 'Twice' }),
        ),
      );
      expect(new Set(repeated.map((t) => t.id)).size).toBe(1);

      await expect(
        ledger.revertTransaction(deposit.id, { reason: 'Another' }),
      ).rejects.toThrow(errorWith(ErrorCode.LEDGER_ALREADY_REVERTED));
      expect(await balanceOf(wallet)).toBe(0);
    });

    it('reports an unknown transaction', async () => {
      await expect(ledger.revertTransaction(999_999, {})).rejects.toThrow(
        errorWith(ErrorCode.LEDGER_TRANSACTION_NOT_FOUND),
      );
    });
  });

  describe('listing over HTTP', () => {
    const wallet = account();
    const list = async (query: object) => {
      const { body } = await http('get', '/ledger/transactions')
        .query({ account: wallet, ...query })
        .expect(200);
      return body as ListLedgerTransactionsResponseDto;
    };

    let ids: number[];
    let revertId: number;

    beforeAll(async () => {
      ids = [];
      for (const [index, amount] of [10, 20, 30, 40].entries()) {
        const { id } = await create([move('world', wallet, amount)], {
          reference: `${wallet}-${index}`,
          metadata: { type: index % 2 ? 'odd' : 'even', note: 'a:b' },
        });
        ids.push(id);
      }
      revertId = (await ledger.revertTransaction(ids[1]!, {})).id;
    });

    it('pages both ways with the right total, balances and reverts', async () => {
      const first = await list({ page_size: 2 });
      expect(first.data.map((t) => t.id)).toEqual([revertId, ids[3]]);
      expect(first.meta).toMatchObject({
        total: 5,
        page_size: 2,
        previous: null,
      });

      const second = await list({ cursor: first.meta.next });
      expect(second.data.map((t) => t.id)).toEqual([ids[2], ids[1]]);
      expect(second.meta).toMatchObject({ total: 5, page_size: 2 });
      expect(second.data.map((t) => t.reverted_by)).toEqual([null, revertId]);
      expect(second.data[0]!.balances_after).toContainEqual({
        account: wallet,
        asset: 'USD/2',
        balance: 60,
      });

      const last = await list({ cursor: second.meta.next });
      expect(last.data.map((t) => t.id)).toEqual([ids[0]]);
      expect(last.meta.next).toBeNull();

      const back = await list({ cursor: second.meta.previous });
      expect(back.data.map((t) => t.id)).toEqual([revertId, ids[3]]);
    });

    it('filters by reference, metadata and date', async () => {
      const idsOf = async (query: object) => {
        const { data, meta } = await list(query);
        expect(meta.total).toBe(data.length);
        return data.map((t) => t.id);
      };
      const { created_at } = await ledger.getTransaction(ids[2]!);
      const next = new Date(created_at.getTime() + 1).toISOString();

      await expect(idsOf({ reference: `${wallet}-0` })).resolves.toEqual([
        ids[0],
      ]);
      await expect(idsOf({ metadata: 'type:odd' })).resolves.toEqual([
        ids[3],
        ids[1],
      ]);
      await expect(
        idsOf({ metadata: ['type:even', 'note:a:b'] }),
      ).resolves.toEqual([ids[2], ids[0]]);
      await expect(idsOf({ to: next })).resolves.toEqual([
        ids[2],
        ids[1],
        ids[0],
      ]);
      await expect(idsOf({ from: next })).resolves.toEqual([revertId, ids[3]]);
      await expect(idsOf({ account: account() })).resolves.toEqual([]);
    });

    it.each([
      { cursor: 'garbage' },
      { cursor: Buffer.from('{}').toString('base64url') },
      { page_size: 101 },
      { account: 'users:' },
      { metadata: 'type' },
      { from: 'yesterday' },
      { metadata: ['type:sale', 'type:refund'] },
    ])('refuses %j with a 400', async (query) => {
      await http('get', '/ledger/transactions').query(query).expect(400);
    });

    it.each<[string, (cursor: Record<string, unknown>) => object]>([
      [
        'only a first id',
        () => ({ column: 'id', order: 1, pageSize: 5, paginationID: 0 }),
      ],
      ['no bottom', (cursor) => ({ ...cursor, bottom: undefined })],
      ['an id of zero', (cursor) => ({ ...cursor, paginationID: 0 })],
      [
        'the filters of another account',
        (cursor) => ({
          ...cursor,
          filters: {
            ...(cursor.filters as object),
            qb: { $and: [{ $match: { account: 'world' } }] },
          },
        }),
      ],
      [
        'a filter that Formance cannot read',
        (cursor) => ({
          ...cursor,
          filters: {
            ...(cursor.filters as object),
            qb: { $match: { 'metadata[]': '1' } },
          },
        }),
      ],
    ])('refuses a changed cursor with %s', async (_, change) => {
      const { meta } = await list({ page_size: 2 });
      const cursor = JSON.parse(
        Buffer.from(meta.next!, 'base64url').toString(),
      ) as Record<string, unknown>;
      const changed = Buffer.from(JSON.stringify(change(cursor))).toString(
        'base64url',
      );

      await http('get', '/ledger/transactions')
        .query({ account: wallet, cursor: changed })
        .expect(400);
    });

    it('follows a cursor with every filter set', async () => {
      const filters = {
        metadata: ['note:a:b', 'type:even'],
        from: '2026-01-01',
        to: '2999-01-01T00:00:00+02:00',
      };
      const first = await list({ ...filters, page_size: 1 });
      const second = await list({ ...filters, cursor: first.meta.next });
      const back = await list({ ...filters, cursor: second.meta.previous });

      expect(first.data.map((t) => t.id)).toEqual([ids[2]]);
      expect(second.data.map((t) => t.id)).toEqual([ids[0]]);
      expect(second.meta).toMatchObject({ total: 2, next: null });
      expect(back.data).toEqual(first.data);
      expect(back.meta.previous).toBeNull();
    });

    it('pages without any filter', async () => {
      const page = async (query: object) =>
        (await http('get', '/ledger/transactions').query(query).expect(200))
          .body as ListLedgerTransactionsResponseDto;
      const first = await page({ page_size: 1 });
      const second = await page({ cursor: first.meta.next });
      expect(second.data[0]!.id).toBe(first.data[0]!.id - 1);
    });
  });

  describe('the other endpoints', () => {
    const body = (wallet: string) => ({
      reference: randomUUID(),
      postings: [move('world', wallet, 1999)],
      metadata: { type: 'adjustment' },
      reason: 'Missing deposit',
    });

    it('creates, reads, changes and reverts a transaction', async () => {
      const wallet = account();
      const created = (
        await http('post', '/ledger/transactions')
          .send(body(wallet))
          .expect(201)
      ).body as LedgerTransactionResponseDto;
      expect(created).toMatchObject({
        created_by: superAdmin.id,
        reason: 'Missing deposit',
        metadata: { type: 'adjustment' },
      });

      const path = `/ledger/transactions/${created.id}`;
      const read = await http('get', path, reader).expect(200);
      expect(read.body).toEqual(created);

      const updated = await http('patch', `${path}/metadata`)
        .send({ metadata: { course_id: '7' } })
        .expect(200);
      expect(updated.body).toEqual({
        ...created,
        metadata: { type: 'adjustment', course_id: '7' },
      });

      const reverted = await http('post', `${path}/revert`)
        .send({ reason: 'Wrong wallet' })
        .expect(201);
      expect(reverted.body).toMatchObject({
        reverts: created.id,
        created_by: superAdmin.id,
        reason: 'Wrong wallet',
        metadata: {},
      });

      const holder = await http('get', `/ledger/accounts/${wallet}`, reader);
      expect(holder.body).toEqual({
        address: wallet,
        balances: [{ asset: 'USD/2', balance: 0 }],
      });
    });

    it('returns zero for an account that was never used', async () => {
      const wallet = account();
      const { body } = await http('get', `/ledger/accounts/${wallet}`).expect(
        200,
      );
      expect(body).toEqual({
        address: wallet,
        balances: [{ asset: 'USD/2', balance: 0 }],
      });
    });

    it('ignores an overdraft', async () => {
      const wallet = account();
      const response = await http('post', '/ledger/transactions')
        .send({
          ...body(wallet),
          postings: [move(wallet, 'platform:revenue', 1)],
          overdraft: [wallet],
        })
        .expect(409);
      expect(response.body).toMatchObject({
        error: ErrorCode.LEDGER_INSUFFICIENT_FUNDS,
      });
    });

    it('answers 404 for an unknown transaction', async () => {
      const path = '/ledger/transactions/999999';
      await http('get', path).expect(404);
      await http('patch', `${path}/metadata`)
        .send({ metadata: { a: 'b' } })
        .expect(404);
      await http('post', `${path}/revert`).send({ reason: 'x' }).expect(404);
    });

    it.each<object>([
      { reason: undefined },
      { reason: '  ' },
      { metadata: { created_by: 'someone' } },
      { metadata: { type: 1 } },
      { postings: [] },
      { postings: [{ ...move('world', 'a', 1), amount: 1.5 }] },
      { postings: [{ ...move('world', 'a', 1), amount: 2 ** 60 }] },
      { postings: [{ ...move('world', 'a', 1), asset: 'USD/5' }] },
      { postings: [move('world', 'a b', 1)] },
      { postings: [move('world', 'a'.repeat(3000), 1)] },
      { reference: 'a\u0000b' },
      { reason: 'a\u0000b' },
      { metadata: { type: 'a\u0000b' } },
    ])('refuses to create with %j', async (invalid) => {
      await http('post', '/ledger/transactions')
        .send({ ...body(account()), ...invalid })
        .expect(400);
    });

    it('lets an admin do only what the group allows, and a student nothing', async () => {
      const { id } = await create([move('world', account(), 1)]);
      const path = `/ledger/transactions/${id}`;
      const reason = 'x';

      await http('get', '/ledger/transactions', reader).expect(200);
      await http('post', '/ledger/transactions', reader)
        .send(body(account()))
        .expect(403);
      await http('post', `${path}/revert`, reader).send({ reason }).expect(403);
      await http('patch', `${path}/metadata`, reader)
        .send({ metadata: {} })
        .expect(403);

      await http('get', '/ledger/transactions', student).expect(403);
      await http('get', path, student).expect(403);
      await http('get', '/ledger/accounts/world', student).expect(403);
      await request(app.getHttpServer())
        .get('/ledger/transactions')
        .expect(401);
    });

    it('shows the ledger in the health check', async () => {
      const { body } = await request(app.getHttpServer())
        .get('/health-check')
        .expect(200);
      expect(body).toEqual({
        postgres: 'running',
        redis: 'running',
        ledger: 'running',
      });
    });
  });
});
