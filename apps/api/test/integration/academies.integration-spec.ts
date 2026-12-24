import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EmailService } from '@repo/backend/email';
import { PrismaService } from '@repo/backend/prisma';
import { RedisService } from '@repo/backend/redis';
import { AcademyRole, Role } from '@repo/db';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../../src/app.module';
import { AuthService } from '../../src/iam/modules/auth/auth.service';
import { SessionService } from '../../src/iam/modules/auth/session.service';
import { UserRepository } from '../../src/iam/modules/user/user.repository';
import { S3Adapter } from '../../src/storage/s3.adapter';
import { USER_INCLUDE } from '../../src/iam/types/auth.types';

/** A dedicated Redis DB index — never the default one BullMQ/dev use. */
const TEST_REDIS_DB = 15;

const DOMAIN = `${randomUUID()}.integration.test`;
const PNG = Buffer.from('89504e470d0a1a0a0000000d', 'hex');

type AcademyBody = { id: string; name: string; role: AcademyRole };
type UserBody = {
  id: string;
  role: Role;
  confirmed: boolean;
  academies: AcademyBody[] | null;
};

describe('Academies (integration)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let redis: RedisService;
  let auth: AuthService;
  let sessions: SessionService;
  const sendEmail = jest.fn<
    Promise<void>,
    [string, { to: string; variables: object }]
  >();
  const s3 = {
    upload: jest.fn().mockResolvedValue(undefined),
    delete: jest.fn().mockResolvedValue(undefined),
    getUrl: (key: string) => `https://files.test/${key}`,
    getBucket: () => 'bucket',
  };

  const email = (name: string) => `${name}@${DOMAIN}`;

  beforeAll(async () => {
    sendEmail.mockResolvedValue(undefined);
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(EmailService)
      .useValue({ send: sendEmail })
      .overrideProvider(S3Adapter)
      .useValue(s3)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();

    prisma = moduleFixture.get(PrismaService);
    redis = moduleFixture.get(RedisService);
    auth = moduleFixture.get(AuthService);
    sessions = moduleFixture.get(SessionService);
    await redis.client.select(TEST_REDIS_DB);
  });

  afterAll(async () => {
    const users = await prisma.client.user.findMany({
      where: { email: { endsWith: DOMAIN } },
      include: { academy_memberships: true },
    });
    for (const { id } of users) {
      await sessions.removeAllForUser(id);
      await redis.client.del(`email-confirmation-cooldown:${id}`);
    }
    await prisma.client.academy.deleteMany({
      where: {
        id: {
          in: users.flatMap((user) =>
            user.academy_memberships.map((member) => member.academy_id),
          ),
        },
      },
    });
    await prisma.client.user.deleteMany({
      where: { id: { in: users.map(({ id }) => id) } },
    });
    await app.close();
  });

  const createUser = (name: string, role: Role) =>
    prisma.client.user.create({
      data: { email: email(name), name, role, confirmed: true },
      include: USER_INCLUDE,
    });

  /** Signs in without the rate-limited endpoint. */
  const tokenOf = async (id: string, permissions: string[] = []) => {
    const user = await prisma.client.user.findUniqueOrThrow({
      where: { id },
      include: USER_INCLUDE,
    });
    return (await auth.startSession(user, permissions)).access_token;
  };

  const call = (
    method: 'get' | 'post' | 'patch' | 'delete',
    path: string,
    token?: string,
  ) => {
    const call = request(app.getHttpServer())[method](path);
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
  };

  const registerAcademy = (name: string, academyName: string) =>
    call('post', '/auth/register/academy')
      .field({
        email: email(name),
        password: 'correcthorsebattery',
        name,
        academy_name: academyName,
        academy_description: 'About',
      })
      .attach('academy_logo', PNG, 'logo.png');

  const join = (academyId: string, userId: string, role: AcademyRole) =>
    prisma.client.academyMember.create({
      data: { academy_id: academyId, user_id: userId, role },
    });

  const filesNamed = (name: string) =>
    prisma.client.fileMetadata.findMany({ where: { name } });

  it('register with an academy -> confirm -> roles -> removal -> deletion', async () => {
    // 1. The account, the academy, its logo and the ownership are one sign-up.
    await call('post', '/auth/check-email')
      .send({ email: email('owner') })
      .expect(204);
    const registered = (
      await registerAcademy('owner', 'Belta Academy').expect(201)
    ).body as UserBody;
    expect(registered).toMatchObject({
      role: Role.academy_moderator,
      confirmed: false,
    });
    expect(sendEmail).toHaveBeenCalledWith(
      'verify-email',
      expect.objectContaining({ to: email('owner') }),
    );
    const taken = await call('post', '/auth/check-email')
      .send({ email: email('owner') })
      .expect(409);
    expect(taken.body).toMatchObject({ error: 'EMAIL_ALREADY_EXISTS' });

    const me = (
      await call('get', '/users/me', await tokenOf(registered.id)).expect(200)
    ).body as UserBody;
    const [academy] = me.academies ?? [];
    expect(academy).toMatchObject({
      name: 'Belta Academy',
      role: AcademyRole.owner,
      logo: { url: expect.stringContaining('https://files.test/') as string },
    });
    const academyId = academy?.id ?? '';
    const path = `/academies/${academyId}`;

    // 2. Nothing in the academy works until the email is confirmed.
    const early = await call('get', path, await tokenOf(registered.id)).expect(
      403,
    );
    expect(early.body).toMatchObject({ error: 'EMAIL_NOT_CONFIRMED' });
    await prisma.client.user.update({
      where: { id: registered.id },
      data: { confirmed: true },
    });
    const owner = await tokenOf(registered.id);

    // 3. Each role gets its own view of the same routes.
    const moderatorUser = await createUser('moderator', Role.student);
    const teacherUser = await createUser('teacher', Role.teacher);
    const outsiderUser = await createUser('outsider', Role.teacher);
    const adminUser = await createUser('admin', Role.admin);
    await join(academyId, moderatorUser.id, AcademyRole.academy_moderator);
    await join(academyId, teacherUser.id, AcademyRole.teacher);
    const moderator = await tokenOf(moderatorUser.id);
    const teacher = await tokenOf(teacherUser.id);
    const outsider = await tokenOf(outsiderUser.id);
    const admin = await tokenOf(adminUser.id, ['users:*', 'academies:*']);
    const blindAdmin = await tokenOf(adminUser.id, ['users:*']);

    for (const [token, role] of [
      [owner, AcademyRole.owner],
      [moderator, AcademyRole.academy_moderator],
      [teacher, AcademyRole.teacher],
      [admin, null],
    ] as const) {
      const response = await call('get', path, token).expect(200);
      expect(response.body).toMatchObject({ name: 'Belta Academy', role });
    }
    await call('get', path, outsider).expect(403);
    await call('get', path, blindAdmin).expect(403);
    for (const id of [randomUUID(), 'nonsense', '%00']) {
      const response = await call('get', `/academies/${id}`, admin).expect(404);
      expect(response.body).toMatchObject({ error: 'ACADEMY_NOT_FOUND' });
    }

    await call('get', '/academies', owner).expect(403);
    await call('get', '/academies?search=belta', admin).expect(200);

    await call('patch', path, moderator).send({ name: 'Mine' }).expect(403);
    const updated = await call('patch', path, owner)
      .field('description', '')
      .expect(200);
    expect(updated.body).toMatchObject({
      name: 'Belta Academy',
      description: null,
    });

    const everyone = await call('get', `${path}/members`, moderator).expect(
      200,
    );
    expect(everyone.body).toMatchObject({ meta: { total: 3 } });
    const teachers = await call(
      'get',
      `${path}/members?role=owner&status=left`,
      teacher,
    ).expect(200);
    expect(teachers.body).toEqual({
      data: [
        {
          user: {
            id: teacherUser.id,
            name: 'teacher',
            email: email('teacher'),
            avatar: null,
          },
          joined_at: expect.any(String) as string,
          profit_share: null,
        },
      ],
      meta: { total: 1, page: 1, limit: 20 },
    });

    // 4. An admin without academies:read sees no academies of a user.
    const visible = await call('get', `/users/${teacherUser.id}`, admin);
    expect((visible.body as UserBody).academies).toHaveLength(1);
    const hidden = await call('get', `/users/${teacherUser.id}`, blindAdmin);
    expect((hidden.body as UserBody).academies).toBeNull();
    const filter = `/users?limit=1&academy_id=${academyId}`;
    const filtered = await call('get', filter, admin).expect(200);
    expect(filtered.body).toMatchObject({ meta: { total: 3 } });
    const ignored = await call('get', filter, blindAdmin).expect(200);
    const { meta } = ignored.body as { meta: { total: number } };
    expect(meta.total).toBeGreaterThan(3);

    // 5. Who can remove whom, and who can leave.
    const members = `${path}/members`;
    const ownerRemoval = await call(
      'delete',
      `${members}/${registered.id}`,
      moderator,
    ).expect(409);
    expect(ownerRemoval.body).toMatchObject({
      error: 'ACADEMY_OWNER_CANNOT_LEAVE',
    });
    await call('delete', `${members}/${moderatorUser.id}`, moderator).expect(
      403,
    );
    await call('delete', `${members}/me`, owner).expect(403);
    await call('delete', `${members}/me`, admin).expect(403);
    await call('delete', `${members}/me`, moderator).expect(204);
    expect(sendEmail).toHaveBeenCalledWith(
      'academy-member-left',
      expect.objectContaining({ to: email('moderator') }),
    );
    await call('get', path, moderator).expect(403);

    // 6. Deleting a member ends the membership; deleting the owner is refused.
    await call('delete', `/users/${teacherUser.id}`, admin).expect(204);
    const left = await call('get', `${members}?status=left`, owner).expect(200);
    expect(left.body).toMatchObject({ meta: { total: 2 } });
    const ownerDeletion = await call(
      'delete',
      `/users/${registered.id}`,
      admin,
    ).expect(409);
    expect(ownerDeletion.body).toMatchObject({ error: 'USER_OWNS_ACADEMY' });
    await call('get', '/users/me', owner).expect(200);

    // 7. The deleted teacher's email comes back as the owner of a new academy only.
    const reused = (
      await registerAcademy('teacher', 'Second Academy').expect(201)
    ).body as UserBody;
    expect(reused).toMatchObject({
      id: teacherUser.id,
      role: Role.academy_moderator,
      confirmed: false,
    });
    const again = await call(
      'get',
      '/users/me',
      await tokenOf(reused.id),
    ).expect(200);
    expect((again.body as UserBody).academies).toEqual([
      expect.objectContaining({
        name: 'Second Academy',
        role: AcademyRole.owner,
      }),
    ]);

    // 8. The owner becomes a teacher account once and keeps the academy.
    await call('patch', '/users/me', owner)
      .send({ role: Role.teacher })
      .expect(200);
    const twice = await call('patch', '/users/me', owner)
      .send({ role: Role.student })
      .expect(409);
    expect(twice.body).toMatchObject({ error: 'ROLE_CANNOT_BE_CHANGED' });
    await call('get', path, owner).expect(200);
  });

  it('leaves nothing behind when the sign-up cannot be saved', async () => {
    const name = `${randomUUID()}.png`;

    // The write fails after the upload.
    const write = jest
      .spyOn(app.get(UserRepository, { strict: false }), 'create')
      .mockRejectedValueOnce(new Error('db down'));
    await call('post', '/auth/register/academy')
      .field({
        email: email('unsaved'),
        password: 'correcthorsebattery',
        name: 'unsaved',
        academy_name: 'Unsaved Academy',
      })
      .attach('academy_logo', PNG, name)
      .expect(500);
    write.mockRestore();

    const user = await prisma.client.user.findUnique({
      where: { email: email('unsaved') },
    });
    expect(user).toBeNull();
    const files = await filesNamed(name);
    expect(files).toHaveLength(1);
    expect(files[0]?.deleted_at).not.toBeNull();
  });

  it('never deletes the owner of an academy created at the same moment', async () => {
    const adminUser = await createUser('racing-admin', Role.admin);
    const admin = await tokenOf(adminUser.id, ['users:*']);

    for (let round = 0; round < 10; round++) {
      const user = await createUser(`racer-${round}`, Role.teacher);
      const token = await tokenOf(user.id);
      const [creation, deletion] = await Promise.all([
        call('post', '/academies', token).send({ name: 'Racing Academy' }),
        call('delete', `/users/${user.id}`, admin),
      ]);

      const { deleted_at, academy_memberships } =
        await prisma.client.user.findUniqueOrThrow({
          where: { id: user.id },
          include: { academy_memberships: true },
        });
      const isDeleted = deletion.status === 204;
      expect(deleted_at !== null).toBe(isDeleted);
      expect(academy_memberships).toHaveLength(isDeleted ? 0 : 1);
      expect(creation.status === 201).toBe(!isDeleted);
    }
  });

  it('gives a deleted email to only one of two simultaneous sign-ups', async () => {
    const deleted = await prisma.client.user.create({
      data: { email: email('reused'), name: 'Old', deleted_at: new Date() },
    });

    const responses = await Promise.all([
      registerAcademy('reused', 'One'),
      registerAcademy('reused', 'Two'),
    ]);

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
    await expect(
      prisma.client.academyMember.count({ where: { user_id: deleted.id } }),
    ).resolves.toBe(1);
  });

  it('gives a new email to only one of two accounts created at the same moment', async () => {
    const adminUser = await createUser('creating-admin', Role.admin);
    const admin = await tokenOf(adminUser.id, ['users:*']);
    const newUser = { email: email('new'), name: 'New' };

    const responses = await Promise.all([
      call('post', '/users', admin).send(newUser),
      call('post', '/users', admin).send(newUser),
    ]);

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
  });

  it('allows one owner per academy', async () => {
    const first = await createUser('first', Role.student);
    const second = await createUser('second', Role.student);
    const created = await call('post', '/academies', await tokenOf(first.id))
      .send({ name: 'Third Academy' })
      .expect(201);

    await expect(
      join((created.body as AcademyBody).id, second.id, AcademyRole.owner),
    ).rejects.toThrow(/Unique constraint/);
  });
});
