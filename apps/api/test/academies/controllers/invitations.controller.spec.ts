import type { InvitationAnswersService } from '../../../src/academies/modules/invitations/invitation-answers.service';
import { InvitationsController } from '../../../src/academies/controllers/invitations.controller';
import { AUTH_OPTIONS_KEY } from '../../../src/iam/constants/auth.constants';
import type { RequestUser } from '../../../src/iam/types/auth.types';
import { academyRow } from '../../helpers/rows';

const user = { id: 'user-1' } as RequestUser;
const signedIn = { public: false, ignore_email_confirmation: true };

describe('InvitationsController', () => {
  const service = {
    lookup: jest.fn(),
    accept: jest.fn(),
    decline: jest.fn(),
  };
  const controller = new InvitationsController(
    service as unknown as InvitationAnswersService,
  );
  const { lookup, accept, decline } = InvitationsController.prototype;

  it.each([
    ['lookup', lookup, { public: true }],
    ['accept', accept, signedIn],
    ['decline', decline, signedIn],
  ])('%s is open to whom it should be', (_, route, options) => {
    expect(Reflect.getMetadata(AUTH_OPTIONS_KEY, route)).toEqual(options);
  });

  it('lookup maps the invitation', async () => {
    service.lookup.mockResolvedValue({
      academy: academyRow(),
      email: 'new@beltacourses.com',
      role: 'teacher',
      has_account: true,
    });

    const result = await controller.lookup({ token: 'a-token' });

    expect(result.academy).not.toHaveProperty('description');
    expect(service.lookup).toHaveBeenCalledWith('a-token');
  });

  it('accept and decline answer as the caller', async () => {
    await controller.accept(user, { token: 'a-token' });
    await controller.decline(user, { token: 'b-token' });

    expect(service.accept).toHaveBeenCalledWith(user, 'a-token');
    expect(service.decline).toHaveBeenCalledWith(user, 'b-token');
  });
});
