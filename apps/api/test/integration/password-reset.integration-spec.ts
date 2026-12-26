import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EmailService } from '@repo/backend/email';
import { RedisService } from '@repo/backend/redis';
import { Role } from '../../src/iam/prisma/generated/enums';
import request from 'supertest';
import type { App } from 'supertest/types';
import { IamPrismaService } from '../../src/iam/prisma/iam-prisma.service';
import { AppModule } from '../../src/app.module';
import { PasswordService } from '../../src/iam/modules/auth/password.service';
import { SessionService } from '../../src/iam/modules/auth/session.service';

/** A dedicated Redis DB index — never the default one BullMQ/dev use. */
const TEST_REDIS_DB = 15;

type SentEmail = {
  to: string;
  locale: string;
  variables: { resetUrl?: string; setPasswordUrl?: string };
};

describe('Password reset (integration)', () => {
  let app: INestApplication<App>;
  let prisma: IamPrismaService;
  let redis: RedisService;
  let sessionService: SessionService;
  const sendEmail = jest.fn<Promise<void>, [string, SentEmail]>();

  const oldPassword = 'correcthorsebattery';
  const newPassword = 'a-brand-new-password';
  const studentEmail = `student-${randomUUID()}@integration.test`;
  const superAdminEmail = `super-admin-${randomUUID()}@integration.test`;
  const invitedEmail = `invited-${randomUUID()}@integration.test`;
  const emails = [studentEmail, superAdminEmail, invitedEmail];

  beforeAll(async () => {
    sendEmail.mockResolvedValue(undefined);
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(EmailService)
      .useValue({ send: sendEmail })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();

    prisma = moduleFixture.get(IamPrismaService);
    redis = moduleFixture.get(RedisService);
    sessionService = moduleFixture.get(SessionService);
    await redis.client.select(TEST_REDIS_DB);

    const hashed_password = await moduleFixture
      .get(PasswordService)
      .hash(oldPassword);
    await prisma.client.user.createMany({
      data: [
        {
          email: studentEmail,
          hashed_password,
          name: 'Integration Student',
          role: Role.student,
        },
        {
          email: superAdminEmail,
          hashed_password,
          name: 'Integration Super Admin',
          role: Role.super_admin,
          confirmed: true,
        },
      ],
    });
  });

  afterAll(async () => {
    const users = await prisma.client.user.findMany({
      where: { email: { in: emails } },
      select: { id: true },
    });
    for (const { id } of users) {
      await sessionService.removeAllForUser(id);
      await redis.client.del(
        `password-reset:${id}`,
        `password-reset-cooldown:${id}`,
      );
    }
    await prisma.client.user.deleteMany({ where: { email: { in: emails } } });
    await app.close();
  });

  const post = (path: string, body: object, accessToken?: string) => {
    const call = request(app.getHttpServer()).post(path);
    if (accessToken) void call.set('Authorization', `Bearer ${accessToken}`);
    return call.send(body);
  };

  const accessTokenOf = (response: { body: unknown }): string =>
    (response.body as { access_token: string }).access_token;

  const login = async (email: string, path = '/auth/login') =>
    accessTokenOf(
      await post(path, { email, password: oldPassword }).expect(200),
    );

  const expectMe = (accessToken: string, status: number) =>
    request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(status);

  const emailsTo = (email: string): SentEmail[] =>
    sendEmail.mock.calls
      .map(([, input]) => input)
      .filter((i) => i.to === email);

  /** Forgot-password answers before it sends, so the email has to be awaited. */
  const waitForEmail = async (email: string): Promise<SentEmail> => {
    for (let i = 0; i < 100; i++) {
      const [sent] = emailsTo(email);
      if (sent) return sent;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    throw new Error(`No email was sent to ${email}`);
  };

  it('forgot -> reset -> other sessions gone -> change', async () => {
    const first = await login(studentEmail);
    const second = await login(studentEmail);

    // 1. An unknown email gets the same answer and no email.
    await post('/auth/forgot-password', {
      email: 'nobody@integration.test',
    }).expect(204);

    // 2. A known one gets a link; a second request within a minute is skipped.
    await post('/auth/forgot-password', { email: studentEmail })
      .set('Accept-Language', 'ar')
      .expect(204);
    const sent = await waitForEmail(studentEmail);
    await post('/auth/forgot-password', { email: studentEmail }).expect(204);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(emailsTo(studentEmail)).toHaveLength(1);
    expect(emailsTo('nobody@integration.test')).toHaveLength(0);

    const link = new URL(sent.variables.resetUrl ?? '');
    expect(link.pathname).toBe('/ar/reset-password');
    expect(link.searchParams.has('first_password')).toBe(false);
    const token = link.searchParams.get('token');

    const { id } = await prisma.client.user.findUniqueOrThrow({
      where: { email: studentEmail },
    });
    const ttl = await redis.client.ttl(`password-reset:${id}`);
    expect(ttl).toBeGreaterThan(1700);
    expect(ttl).toBeLessThanOrEqual(1800);

    // 3. Reusing the current password is refused and keeps the link usable.
    const reset = { token, logout_other_sessions: true };
    const unchanged = await post('/auth/reset-password', {
      ...reset,
      new_password: oldPassword,
    }).expect(400);
    expect(unchanged.body).toMatchObject({ error: 'PASSWORD_UNCHANGED' });

    // 4. Of two parallel submits exactly one wins.
    const results = await Promise.all([
      post('/auth/reset-password', { ...reset, new_password: newPassword }),
      post('/auth/reset-password', { ...reset, new_password: newPassword }),
    ]);
    const winner = results.find((r) => r.status === 200);
    const loser = results.find((r) => r.status === 400);
    if (!winner || !loser) throw new Error('Expected one 200 and one 400');
    // Whether the loser fails before or after the winner's write, it must fail.
    expect(['INVALID_RESET_TOKEN', 'PASSWORD_UNCHANGED']).toContain(
      (loser.body as { error: string }).error,
    );

    // 5. The link is spent, the old sessions and password are gone.
    const replay = await post('/auth/reset-password', {
      ...reset,
      new_password: 'yet-another-password',
    }).expect(400);
    expect(replay.body).toMatchObject({ error: 'INVALID_RESET_TOKEN' });
    await expectMe(first, 401);
    await expectMe(second, 401);
    const current = accessTokenOf(winner);
    await expectMe(current, 200);
    await post('/auth/login', {
      email: studentEmail,
      password: oldPassword,
    }).expect(401);
    const other = accessTokenOf(
      await post('/auth/login', {
        email: studentEmail,
        password: newPassword,
      }).expect(200),
    );

    // 6. Change: a wrong old password is a 400; success replaces only the caller.
    const wrong = await post(
      '/auth/change-password',
      {
        old_password: 'wrong-password',
        new_password: oldPassword,
        logout_other_sessions: false,
      },
      current,
    ).expect(400);
    expect(wrong.body).toMatchObject({ error: 'INCORRECT_PASSWORD' });

    const changed = await post(
      '/auth/change-password',
      {
        old_password: newPassword,
        new_password: oldPassword,
        logout_other_sessions: false,
      },
      current,
    ).expect(200);
    await expectMe(current, 401);
    await expectMe(other, 200);
    await expectMe(accessTokenOf(changed), 200);
  });

  it('a user created by staff sets a first password from the emailed link', async () => {
    const admin = await login(superAdminEmail, '/auth/moderators/login');
    const created = await post(
      '/users',
      {
        email: invitedEmail,
        name: 'Invited',
        role: Role.student,
        password: oldPassword,
      },
      admin,
    ).expect(201);
    const { id } = created.body as { id: string };

    // The password in the body was ignored.
    await post('/auth/login', {
      email: invitedEmail,
      password: oldPassword,
    }).expect(401);

    const [sent] = emailsTo(invitedEmail);
    const link = new URL(sent?.variables.setPasswordUrl ?? '');
    expect(link.searchParams.get('first_password')).toBe('true');
    expect(await redis.client.ttl(`password-reset:${id}`)).toBeGreaterThan(
      5 * 60 * 60,
    );

    const response = await post('/auth/reset-password', {
      token: link.searchParams.get('token'),
      new_password: newPassword,
      logout_other_sessions: true,
    }).expect(200);
    await expectMe(accessTokenOf(response), 200);
  });
});
