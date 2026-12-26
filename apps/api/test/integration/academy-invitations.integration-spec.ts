import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EmailService } from '@repo/backend/email';
import { RedisService } from '@repo/backend/redis';
import { AcademyRole, Role } from '../../src/iam/prisma/generated/enums';
import { type User } from '../../src/iam/prisma/generated/client';
import request from 'supertest';
import type { App } from 'supertest/types';
import { IamPrismaService } from '../../src/iam/prisma/iam-prisma.service';
import { AppModule } from '../../src/app.module';
import { AuthService } from '../../src/iam/modules/auth/auth.service';
import { SessionService } from '../../src/iam/modules/auth/session.service';
import { USER_INCLUDE } from '../../src/iam/types/auth.types';
import { UploadsAdapter } from '../../src/storage/uploads.adapter';
import { FakeUploads } from './fake-uploads';

/** A dedicated Redis DB index — never the default one BullMQ/dev use. */
const TEST_REDIS_DB = 15;

const DOMAIN = `${randomUUID()}.integration.test`;
const PASSWORD = 'correcthorsebattery';

type InvitationBody = {
  id: string;
  email: string;
  status: string;
  expires_at: string;
};
type ErrorBody = { error: string };

describe('Academy invitations (integration)', () => {
  let app: INestApplication<App>;
  let prisma: IamPrismaService;
  let auth: AuthService;
  let sessions: SessionService;
  const sendEmail = jest.fn<
    Promise<void>,
    [string, { to: string; variables: { invitationUrl: string } }]
  >();

  const email = (name: string) => `${name}@${DOMAIN}`;

  beforeAll(async () => {
    sendEmail.mockResolvedValue(undefined);
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(EmailService)
      .useValue({ send: sendEmail })
      .overrideProvider(UploadsAdapter)
      .useValue(new FakeUploads())
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();

    prisma = moduleFixture.get(IamPrismaService);
    auth = moduleFixture.get(AuthService);
    sessions = moduleFixture.get(SessionService);
    await moduleFixture.get(RedisService).client.select(TEST_REDIS_DB);
  });

  afterAll(async () => {
    const users = await prisma.client.user.findMany({
      where: { email: { endsWith: DOMAIN, mode: 'insensitive' } },
      include: { academy_memberships: true },
    });
    for (const { id } of users) await sessions.removeAllForUser(id);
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

  const createUser = (
    address: string,
    { role = Role.student, ...data }: Partial<User> = {},
  ) =>
    prisma.client.user.create({
      data: { email: address, name: 'Jane', role, confirmed: true, ...data },
    });

  /** Signs in without the rate-limited endpoint. */
  const tokenOf = async (id: string, permissions: string[] = []) => {
    const user = await prisma.client.user.findUniqueOrThrow({
      where: { id },
      include: USER_INCLUDE,
    });
    return (await auth.startSession(user, permissions)).access_token;
  };

  const createAcademy = async () => {
    const owner = await createUser(email(`owner-${randomUUID()}`));
    const academy = await prisma.client.academy.create({
      data: {
        name: 'Belta Academy',
        members: { create: { user_id: owner.id, role: AcademyRole.owner } },
      },
    });
    return {
      id: academy.id,
      ownerId: owner.id,
      owner: await tokenOf(owner.id),
      invitations: `/academies/${academy.id}/invitations`,
    };
  };
  type Academy = Awaited<ReturnType<typeof createAcademy>>;

  const call = (
    method: 'get' | 'post' | 'delete',
    path: string,
    token?: string,
  ) => {
    const pending = request(app.getHttpServer())[method](path);
    return token ? pending.set('Authorization', `Bearer ${token}`) : pending;
  };

  const emailsTo = (address: string) =>
    sendEmail.mock.calls.filter(([, { to }]) => to === address);

  const lastLinkToken = (address: string): string => {
    const url = emailsTo(address).at(-1)?.[1].variables.invitationUrl ?? '';
    return new URL(url).searchParams.get('token') ?? '';
  };

  const invite = async (
    { invitations, owner }: Academy,
    address: string,
    role: AcademyRole = AcademyRole.teacher,
  ) => {
    const response = await call('post', invitations, owner)
      .send({ email: address, role })
      .expect(201);
    const invitation = response.body as InvitationBody;
    return { ...invitation, token: lastLinkToken(invitation.email) };
  };

  const answer = (
    action: 'lookup' | 'accept' | 'decline',
    token: string,
    session?: string,
  ) => call('post', `/invitations/${action}`, session).send({ token });

  const register = (invitation_token: string) =>
    call('post', '/auth/register/invitation').send({
      invitation_token,
      name: 'Jane Doe',
      password: PASSWORD,
    });

  const membershipOf = (academyId: string, userId: string) =>
    prisma.client.academyMember.findUnique({
      where: { academy_id_user_id: { academy_id: academyId, user_id: userId } },
    });

  const errorOf = (response: { body: unknown }) =>
    (response.body as ErrorBody).error;

  it('accepts as the invited account only, once, and confirms the email', async () => {
    const academy = await createAcademy();
    const typed = `Jane.${randomUUID()}@${DOMAIN.toUpperCase()}`;
    const invited = await createUser(typed, { confirmed: false });
    const session = await tokenOf(invited.id);
    const { token, email: stored } = await invite(academy, ` ${typed} `);
    expect(stored).toBe(typed.toLowerCase());

    const lookup = await answer('lookup', token).expect(200);
    expect(lookup.body).toEqual({
      academy: { id: academy.id, name: 'Belta Academy', logo: null },
      email: typed,
      role: 'teacher',
      profit_share: null,
      has_account: true,
    });

    await answer('accept', token).expect(401);
    const other = await createUser(email(randomUUID()));
    const refused = await answer(
      'accept',
      token,
      await tokenOf(other.id),
    ).expect(403);
    expect(errorOf(refused)).toBe('INVITATION_FOR_ANOTHER_ACCOUNT');

    await answer('accept', token, session).expect(204);
    await expect(
      prisma.client.user.findUnique({ where: { id: invited.id } }),
    ).resolves.toMatchObject({ confirmed: true, role: Role.student });
    await expect(membershipOf(academy.id, invited.id)).resolves.toMatchObject({
      role: AcademyRole.teacher,
      deleted_at: null,
    });

    for (const action of ['lookup', 'accept', 'decline'] as const) {
      const again = await answer(action, token, session).expect(400);
      expect(errorOf(again)).toBe('INVALID_INVITATION_TOKEN');
    }
    const member = await call('post', academy.invitations, academy.owner)
      .send({ email: typed, role: AcademyRole.academy_moderator })
      .expect(409);
    expect(errorOf(member)).toBe('ALREADY_ACADEMY_MEMBER');
  });

  it('accepts once under simultaneous requests', async () => {
    const academy = await createAcademy();
    const invited = await createUser(email('double'));
    const session = await tokenOf(invited.id);
    const { token } = await invite(academy, invited.email);

    const responses = await Promise.all(
      [1, 2, 3].map(() => answer('accept', token, session)),
    );

    expect(responses.map(({ status }) => status).sort()).toEqual([
      204, 400, 400,
    ]);
    await expect(
      prisma.client.academyMember.count({ where: { user_id: invited.id } }),
    ).resolves.toBe(1);
  });

  it('never leaves an active membership when the account is deleted at the same moment', async () => {
    const academy = await createAcademy();
    const adminUser = await createUser(email('racing-admin'), {
      role: Role.admin,
    });
    const admin = await tokenOf(adminUser.id, ['users:*']);

    for (let round = 0; round < 5; round++) {
      const invited = await createUser(email(`racer-${round}`));
      const session = await tokenOf(invited.id);
      const { token } = await invite(academy, invited.email);

      await Promise.all([
        answer('accept', token, session),
        call('delete', `/users/${invited.id}`, admin).expect(204),
      ]);

      const member = await membershipOf(academy.id, invited.id);
      expect(member?.deleted_at).not.toBeNull();
    }
  });

  it('joins again with the new role after leaving, but not with a leftover link', async () => {
    const academy = await createAcademy();
    const invited = await createUser(email('returning'));
    const session = await tokenOf(invited.id);
    const teacher = await invite(academy, invited.email);
    const inviteModerator = () =>
      invite(academy, invited.email, AcademyRole.academy_moderator);
    const leftover = await inviteModerator();
    const elsewhere = await invite(await createAcademy(), invited.email);
    await answer('accept', teacher.token, session).expect(204);
    const first = await membershipOf(academy.id, invited.id);

    await call('delete', `/academies/${academy.id}/members/me`, session).expect(
      204,
    );
    const refused = await answer('accept', leftover.token, session).expect(400);
    expect(errorOf(refused)).toBe('INVALID_INVITATION_TOKEN');
    await answer('lookup', elsewhere.token).expect(200);

    const moderator = await inviteModerator();
    await answer('accept', moderator.token, session).expect(204);

    const second = await membershipOf(academy.id, invited.id);
    expect(second).toMatchObject({
      id: first?.id,
      role: AcademyRole.academy_moderator,
      deleted_at: null,
    });
    expect(second?.joined_at.getTime()).toBeGreaterThan(
      first?.joined_at.getTime() ?? Infinity,
    );
  });

  it('never downgrades the owner', async () => {
    const academy = await createAcademy();
    const owner = await prisma.client.user.findUniqueOrThrow({
      where: { id: academy.ownerId },
    });
    const { token, id } = await invite(academy, email('placeholder'));
    await prisma.client.academyInvitation.update({
      where: { id },
      data: { email: owner.email },
    });

    await answer('accept', token, academy.owner).expect(409);
    await expect(membershipOf(academy.id, owner.id)).resolves.toMatchObject({
      role: AcademyRole.owner,
    });
  });

  it('registers a confirmed account, once under simultaneous requests', async () => {
    const academy = await createAcademy();
    const { token } = await invite(
      academy,
      email('newcomer'),
      AcademyRole.academy_moderator,
    );
    const other = await invite(academy, email('newcomer'));
    const lookup = await answer('lookup', token).expect(200);
    expect(lookup.body).toMatchObject({ has_account: false });
    const sentBefore = sendEmail.mock.calls.length;

    const responses = await Promise.all([register(token), register(token)]);

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
    const created = responses.find(({ status }) => status === 201);
    expect(created?.body).toMatchObject({
      email: email('newcomer'),
      role: Role.academy_moderator,
      confirmed: true,
    });
    const { id } = created?.body as { id: string };
    await expect(membershipOf(academy.id, id)).resolves.toMatchObject({
      role: AcademyRole.academy_moderator,
      deleted_at: null,
    });
    expect(sendEmail).toHaveBeenCalledTimes(sentBefore);

    const used = await register(token).expect(400);
    expect(errorOf(used)).toBe('INVALID_INVITATION_TOKEN');
    await answer('lookup', other.token).expect(400);
  });

  it('re-creates a deleted account and its ended membership', async () => {
    const academy = await createAcademy();
    const deleted = await createUser(email('recreated'), {
      role: Role.admin,
      bio: 'Old',
      confirmed: false,
      deleted_at: new Date(),
    });
    await prisma.client.academyMember.create({
      data: {
        academy_id: academy.id,
        user_id: deleted.id,
        role: AcademyRole.academy_moderator,
        deleted_at: new Date(),
      },
    });
    const { token } = await invite(academy, deleted.email);

    const response = await register(token).expect(201);

    expect(response.body).toMatchObject({
      id: deleted.id,
      role: Role.teacher,
      confirmed: true,
      bio: null,
    });
    await expect(membershipOf(academy.id, deleted.id)).resolves.toMatchObject({
      role: AcademyRole.teacher,
      deleted_at: null,
    });
  });

  it('sends whoever got an account meanwhile to log in', async () => {
    const academy = await createAcademy();
    const { token } = await invite(academy, email('meanwhile'));
    await createUser(email('Meanwhile'));

    const response = await register(token).expect(409);

    expect(errorOf(response)).toBe('EMAIL_ALREADY_EXISTS');
    await answer('lookup', token).expect(200);
  });

  it('hides from an owner and a moderator that an email belongs to staff', async () => {
    const academy = await createAcademy();
    const moderatorUser = await createUser(email('hiding-moderator'));
    await prisma.client.academyMember.create({
      data: {
        academy_id: academy.id,
        user_id: moderatorUser.id,
        role: AcademyRole.academy_moderator,
      },
    });
    const callers = [academy.owner, await tokenOf(moderatorUser.id)];
    const adminUser = await createUser(email('Staff_0'), { role: Role.admin });
    await createUser(email('staff_1'), { role: Role.super_admin });
    // `_` is a wildcard in LIKE: this address belongs to nobody.
    const nobody = email('staff-0').replace('-', 'x');

    for (const [index, caller] of callers.entries()) {
      const shapes: unknown[] = [];
      for (const address of [email(`staff_${index}`), email(`free${index}`)]) {
        const send = () =>
          call('post', academy.invitations, caller).send({
            email: address,
            role: AcademyRole.teacher,
          });
        const sent = await send().expect(201);
        const { id } = sent.body as InvitationBody;
        const path = `${academy.invitations}/${id}`;
        const again = await send();
        const resent = await call('post', `${path}/resend`, caller);
        const listed = await call(
          'get',
          `${academy.invitations}?search=${address}`,
          caller,
        );
        const cancelled = await call('delete', path, caller);
        shapes.push(
          JSON.parse(
            JSON.stringify(
              [sent, again, resent, listed, cancelled].map(
                ({ status, body }) => ({ status, body: body as unknown }),
              ),
            )
              .replaceAll(address, 'EMAIL')
              .replaceAll(id, 'ID')
              .replaceAll(/\d{4}-[\d-]+T[\d:.]+Z/g, 'DATE'),
          ),
        );
      }
      expect(shapes[0]).toEqual(shapes[1]);
      expect(emailsTo(email(`staff_${index}`))).toHaveLength(0);
      expect(emailsTo(email(`free${index}`))).toHaveLength(2);
    }

    await invite(academy, nobody);
    expect(emailsTo(nobody)).toHaveLength(1);

    const admin = await tokenOf(adminUser.id, ['academies:*']);
    const refused = await call('post', academy.invitations, admin)
      .send({ email: email('staff_0'), role: AcademyRole.teacher })
      .expect(400);
    expect(errorOf(refused)).toBe('STAFF_CANNOT_JOIN_ACADEMY');
  });

  it('keeps invitations inside their academy and the role of the caller', async () => {
    const academy = await createAcademy();
    const other = await createAcademy();
    const moderatorUser = await createUser(email('scoped-moderator'));
    await prisma.client.academyMember.create({
      data: {
        academy_id: academy.id,
        user_id: moderatorUser.id,
        role: AcademyRole.academy_moderator,
      },
    });
    const moderator = await tokenOf(moderatorUser.id);
    const teacher = await invite(academy, email('scoped'));
    const hidden = await invite(
      academy,
      email('scoped'),
      AcademyRole.academy_moderator,
    );

    const attempts = [
      [other.invitations, teacher.id, other.owner],
      [academy.invitations, hidden.id, moderator],
      [academy.invitations, randomUUID(), academy.owner],
    ] as const;
    for (const [path, id, caller] of attempts) {
      for (const response of [
        await call('post', `${path}/${id}/resend`, caller),
        await call('delete', `${path}/${id}`, caller),
      ]) {
        expect(response.status).toBe(404);
        expect(errorOf(response)).toBe('INVITATION_NOT_FOUND');
      }
    }

    const listed = await call(
      'get',
      `${academy.invitations}?role=academy_moderator`,
      moderator,
    ).expect(200);
    expect(listed.body).toMatchObject({
      data: [{ id: teacher.id }],
      meta: { total: 1 },
    });
    for (const [role, status] of [
      [AcademyRole.academy_moderator, 403],
      [AcademyRole.owner, 400],
    ] as const) {
      await call('post', academy.invitations, moderator)
        .send({ email: email('scoped-new'), role })
        .expect(status);
    }
  });

  it('resends and replaces an expired invitation, but not an answered one', async () => {
    const academy = await createAcademy();
    const address = email('late');
    const invitation = await invite(academy, address);
    const path = `${academy.invitations}/${invitation.id}`;
    const expire = (id: string) =>
      prisma.client.academyInvitation.update({
        where: { id },
        data: { expires_at: new Date(Date.now() - 1000) },
      });

    await expire(invitation.id);
    await answer('lookup', invitation.token).expect(400);
    const expired = await call(
      'get',
      `${academy.invitations}?status=expired`,
      academy.owner,
    ).expect(200);
    expect(expired.body).toMatchObject({ data: [{ status: 'expired' }] });

    const resent = await call('post', `${path}/resend`, academy.owner).expect(
      200,
    );
    expect(resent.body).toMatchObject({ id: invitation.id, status: 'pending' });
    const fresh = lastLinkToken(address);
    expect(fresh).not.toBe(invitation.token);
    await answer('lookup', invitation.token).expect(400);
    await answer('lookup', fresh).expect(200);

    await expire(invitation.id);
    const replacement = await invite(academy, address);
    await answer('lookup', fresh).expect(400);
    const all = await call('get', academy.invitations, academy.owner);
    expect(all.body).toMatchObject({
      data: [{ id: replacement.id, status: 'pending' }],
      meta: { total: 1 },
    });

    const invited = await createUser(address);
    const session = await tokenOf(invited.id);
    await answer('decline', replacement.token, session).expect(204);
    const declined = `${academy.invitations}/${replacement.id}`;
    await call('post', `${declined}/resend`, academy.owner).expect(404);
    await call('delete', declined, academy.owner).expect(404);
  });

  it('keeps one pending invitation under simultaneous requests', async () => {
    const academy = await createAcademy();
    const send = () =>
      call('post', academy.invitations, academy.owner).send({
        email: email('twice'),
        role: AcademyRole.teacher,
      });

    const responses = await Promise.all([send(), send()]);

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
    expect(emailsTo(email('twice'))).toHaveLength(1);
  });

  it('limits each caller to 10 sent and resent invitations a minute', async () => {
    const academy = await createAcademy();
    const { id } = await invite(academy, email('limited'));
    const resend = (caller: string) =>
      call('post', `${academy.invitations}/${id}/resend`, caller);

    for (let sent = 1; sent < 10; sent++) {
      await resend(academy.owner).expect(200);
    }

    const refused = await resend(academy.owner).expect(429);
    expect(errorOf(refused)).toBe('TOO_MANY_REQUESTS');
    const adminUser = await createUser(email('unlimited-admin'), {
      role: Role.admin,
    });
    await resend(await tokenOf(adminUser.id, ['academies:*'])).expect(200);
  });
});
