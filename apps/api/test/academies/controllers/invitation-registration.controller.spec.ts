import type { InvitationAnswersService } from '../../../src/academies/modules/invitations/invitation-answers.service';
import { InvitationRegistrationController } from '../../../src/academies/controllers/invitation-registration.controller';
import { AUTH_OPTIONS_KEY } from '../../../src/iam/constants/auth.constants';
import { userRow } from '../../helpers/rows';

describe('InvitationRegistrationController', () => {
  const service = { register: jest.fn().mockResolvedValue(userRow()) };
  const controller = new InvitationRegistrationController(
    service as unknown as InvitationAnswersService,
  );

  it('is public', () => {
    const { register } = InvitationRegistrationController.prototype;

    expect(Reflect.getMetadata(AUTH_OPTIONS_KEY, register)).toEqual({
      public: true,
    });
  });

  it('registers and hides the password hash', async () => {
    const dto = {
      invitation_token: 'a-token',
      name: 'Jane',
      password: 'correcthorse',
    };
    const avatar = { originalname: 'avatar.png' } as Express.Multer.File;

    const result = await controller.register(dto, avatar);

    expect(result).toHaveProperty('id', 'user-1');
    expect(result).not.toHaveProperty('hashed_password');
    expect(service.register).toHaveBeenCalledWith(dto, avatar);
  });
});
