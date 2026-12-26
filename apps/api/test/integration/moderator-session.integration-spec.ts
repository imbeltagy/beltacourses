import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { Role } from '../../src/iam/prisma/generated/enums';
import { PasswordService } from '../../src/iam/modules/auth/password.service';
import { SessionService } from '../../src/iam/modules/auth/session.service';
import { RedisService } from '@repo/backend/redis';
import { IamPrismaService } from '../../src/iam/prisma/iam-prisma.service';
import { AppModule } from '../../src/app.module';

/** A dedicated Redis DB index — never the default one BullMQ/dev use. */
const TEST_REDIS_DB = 15;

function decodeClaims<T>(jwt: string): T {
  const payload = jwt.split('.')[1] ?? '';
  return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as T;
}

describe('Moderator session lifecycle (integration)', () => {
  let app: INestApplication<App>;
  let prisma: IamPrismaService;
  let redis: RedisService;
  let passwordService: PasswordService;
  let sessionService: SessionService;

  const superAdminEmail = `super-admin-${randomUUID()}@integration.test`;
  const adminEmail = `admin-${randomUUID()}@integration.test`;
  const plainPassword = 'correcthorsebattery';

  beforeAll(async () => {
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
    passwordService = moduleFixture.get(PasswordService);
    sessionService = moduleFixture.get(SessionService);

    await redis.client.select(TEST_REDIS_DB);
    await redis.client.flushdb();

    const hashed_password = await passwordService.hash(plainPassword);
    await prisma.client.user.create({
      data: {
        email: superAdminEmail,
        hashed_password,
        name: 'Integration Super Admin',
        role: Role.super_admin,
        confirmed: true,
      },
    });
    await prisma.client.user.create({
      data: {
        email: adminEmail,
        hashed_password,
        name: 'Integration Admin',
        role: Role.admin,
        confirmed: true,
      },
    });
  });

  afterAll(async () => {
    await prisma.client.user.deleteMany({
      where: { email: { endsWith: '@integration.test' } },
    });
    await redis.client.flushdb();
    await app.close();
  });

  it('runs the full moderator session lifecycle', async () => {
    // 1-2. Login and assert Redis holds the session + index.
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/moderators/login')
      .send({ email: adminEmail, password: plainPassword })
      .expect(200);

    const { access_token, refresh_token } = loginResponse.body as {
      access_token: string;
      refresh_token: string;
    };
    expect(access_token).toEqual(expect.any(String));
    expect(refresh_token).toEqual(expect.any(String));

    const claims = decodeClaims<{ sub: string; sid: string }>(access_token);

    const sessionKey = `session:${claims.sid}`;
    const stored = JSON.parse(
      (await redis.client.get(sessionKey)) ?? 'null',
    ) as { userId: string; role: string; hashedRefreshToken: string } | null;
    expect(stored).toMatchObject({ userId: claims.sub, role: 'admin' });
    const ttl = await redis.client.ttl(sessionKey);
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(10 * 60 * 60);

    const indexMembers = await redis.client.smembers(
      `users-sessions:${claims.sub}`,
    );
    expect(indexMembers).toContain(claims.sid);

    // 3. A guarded route with the access token -> 200.
    await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${access_token}`)
      .expect(200);

    // 4. Refresh -> new pair on the same sid, and the new access token works.
    const refreshResponse = await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refresh_token })
      .expect(200);
    const refreshBody = refreshResponse.body as {
      access_token: string;
      refresh_token: string;
      refresh_expires_in: number;
    };
    const newAccessToken = refreshBody.access_token;
    const newRefreshToken = refreshBody.refresh_token;
    expect(newRefreshToken).not.toBe(refresh_token);
    expect(refreshBody.refresh_expires_in).toBe(10 * 60 * 60);

    const newClaims = decodeClaims<{ sid: string }>(newAccessToken);
    expect(newClaims.sid).toBe(claims.sid);

    await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${newAccessToken}`)
      .expect(200);

    // 4b. Single use: replaying the first refresh token is refused.
    await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refresh_token })
      .expect(401);

    // 5. Logout -> 204; the Redis key is gone.
    await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Authorization', `Bearer ${newAccessToken}`)
      .expect(204);

    await expect(redis.client.exists(sessionKey)).resolves.toBe(0);
    await expect(
      redis.client.smembers(`users-sessions:${claims.sub}`),
    ).resolves.not.toContain(claims.sid);

    // 6. The same access token now -> 401 (logout kills access tokens too).
    await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${newAccessToken}`)
      .expect(401);

    // 7. Refresh with the latest refresh token -> 401 (the session is gone).
    await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refresh_token: newRefreshToken })
      .expect(401);

    // 8. A refresh token whose signature was tampered with -> 401.
    const tampered = `${newRefreshToken.slice(0, -1)}${newRefreshToken.at(-1) === 'a' ? 'b' : 'a'}`;
    await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refresh_token: tampered })
      .expect(401);
  });

  it('tracks two logins as two sids, and removeAllForUser kills both', async () => {
    const first = await request(app.getHttpServer())
      .post('/auth/moderators/login')
      .send({ email: superAdminEmail, password: plainPassword })
      .expect(200);
    const second = await request(app.getHttpServer())
      .post('/auth/moderators/login')
      .send({ email: superAdminEmail, password: plainPassword })
      .expect(200);

    const firstBody = first.body as { access_token: string };
    const secondBody = second.body as { access_token: string };

    const firstClaims = decodeClaims<{ sub: string; sid: string }>(
      firstBody.access_token,
    );
    const secondClaims = decodeClaims<{ sub: string; sid: string }>(
      secondBody.access_token,
    );

    const indexMembers = await redis.client.smembers(
      `users-sessions:${firstClaims.sub}`,
    );
    expect(indexMembers.sort()).toEqual(
      [firstClaims.sid, secondClaims.sid].sort(),
    );

    const removed = await sessionService.removeAllForUser(firstClaims.sub);
    expect(removed).toBe(2);

    await expect(
      redis.client.exists(
        `session:${firstClaims.sid}`,
        `session:${secondClaims.sid}`,
      ),
    ).resolves.toBe(0);
    await expect(
      redis.client.exists(`users-sessions:${firstClaims.sub}`),
    ).resolves.toBe(0);
  });
});
