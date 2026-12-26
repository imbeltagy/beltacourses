import { GUARDS_METADATA } from '@nestjs/common/constants';
import { AcademyRole } from '../../../src/iam/prisma/generated/client';
import { AcademyInvitationsController } from '../../../src/iam/controllers/academy-invitations.controller';
import type { AcademyInvitationsService } from '../../../src/iam/modules/invitations/academy-invitations.service';
import { SendInvitationThrottlerGuard } from '../../../src/iam/guards/send-invitation-throttler.guard';
import { AUTH_OPTIONS_KEY } from '../../../src/iam/constants/auth.constants';
import type { RequestUser } from '../../../src/iam/types/auth.types';
import { academyRow, invitationRow } from '../../helpers/rows';

const user = { id: 'user-1' } as RequestUser;
const access = { academy: academyRow(), role: AcademyRole.owner };

const metadataOf = (key: string, route: object): unknown =>
  Reflect.getMetadata(key, route);

describe('AcademyInvitationsController', () => {
  const service = {
    list: jest.fn(),
    send: jest.fn(),
    resend: jest.fn(),
    cancel: jest.fn(),
  };
  const controller = new AcademyInvitationsController(
    service as unknown as AcademyInvitationsService,
  );
  const { list, send, resend, cancel } = AcademyInvitationsController.prototype;

  it.each([
    ['list', list, 'academies:read_invitations'],
    ['send', send, 'academies:send_invitation'],
    ['resend', resend, 'academies:send_invitation'],
    ['cancel', cancel, 'academies:cancel_invitation'],
  ])('%s needs its permission on the academy', (_, route, permissions) => {
    expect(metadataOf(AUTH_OPTIONS_KEY, route)).toEqual({
      permissions,
      access: { academies: { param: 'academyId' } },
    });
  });

  it.each([
    ['send', send],
    ['resend', resend],
  ])('%s is limited per caller', (_, route) => {
    expect(metadataOf(GUARDS_METADATA, route)).toEqual([
      SendInvitationThrottlerGuard,
    ]);
  });

  it('maps the invitations', async () => {
    const dto = { email: 'new@beltacourses.com', role: AcademyRole.teacher };
    service.list.mockResolvedValue({
      data: [invitationRow()],
      meta: { total: 1, page: 1, limit: 20 },
    });
    service.send.mockResolvedValue(invitationRow());
    service.resend.mockResolvedValue(invitationRow());

    const listed = await controller.list(access, { page: 1, limit: 20 });
    const sent = await controller.send(access, user, dto, 'ar');
    const resent = await controller.resend(access, 'invitation-1', 'ar');

    for (const invitation of [listed.data[0], sent, resent]) {
      expect(invitation).toHaveProperty('id', 'invitation-1');
      expect(invitation).not.toHaveProperty('token_hash');
    }
    expect(service.send).toHaveBeenCalledWith(access, user, dto, 'ar');
    expect(service.resend).toHaveBeenCalledWith(access, 'invitation-1', 'ar');
  });

  it('cancel cancels the path invitation', async () => {
    await controller.cancel(access, 'invitation-1');

    expect(service.cancel).toHaveBeenCalledWith(access, 'invitation-1');
  });
});
