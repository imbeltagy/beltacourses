import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '../../../src/iam/prisma/generated/client';
import { AUTH_OPTIONS_KEY } from '../../../src/iam/constants/auth.constants';
import { AuthController } from '../../../src/iam/controllers/auth.controller';
import { IamFacade } from '../../../src/iam/iam.facade';
import { UserResponseDto } from '../../../src/iam/dto/response/user.dto';
import type { RequestUser } from '../../../src/iam/types/auth.types';
import { userRow } from '../../helpers/rows';

describe('AuthController', () => {
  let controller: AuthController;
  let iam: {
    register: jest.Mock;
    registerAcademy: jest.Mock;
    checkEmail: jest.Mock;
    login: jest.Mock;
    loginModerator: jest.Mock;
    refresh: jest.Mock;
    logout: jest.Mock;
    confirmEmail: jest.Mock;
    resendConfirmation: jest.Mock;
    forgotPassword: jest.Mock;
    resetPassword: jest.Mock;
    changePassword: jest.Mock;
  };

  beforeEach(async () => {
    iam = {
      register: jest.fn(),
      registerAcademy: jest.fn(),
      checkEmail: jest.fn(),
      login: jest.fn(),
      loginModerator: jest.fn(),
      refresh: jest.fn(),
      logout: jest.fn(),
      confirmEmail: jest.fn(),
      resendConfirmation: jest.fn(),
      forgotPassword: jest.fn(),
      resetPassword: jest.fn(),
      changePassword: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: IamFacade, useValue: iam }],
    }).compile();

    controller = module.get(AuthController);
  });

  it('register delegates to the service', async () => {
    const dto = {
      email: 'a@example.com',
      password: 'password',
      name: 'A',
      role: Role.student,
    };
    iam.register.mockResolvedValue(userRow());

    const result = await controller.register(dto, undefined, 'ar');

    expect(result).toBeInstanceOf(UserResponseDto);
    expect(result).not.toHaveProperty('hashed_password');
    expect(iam.register).toHaveBeenCalledWith(dto, undefined, 'ar');
  });

  it('register forwards the uploaded avatar file to the service', async () => {
    const dto = {
      email: 'a@example.com',
      password: 'password',
      name: 'A',
      role: Role.student,
    };
    const avatar = { originalname: 'avatar.png' } as Express.Multer.File;
    iam.register.mockResolvedValue(userRow());

    await controller.register(dto, avatar, 'en');

    expect(iam.register).toHaveBeenCalledWith(dto, avatar, 'en');
  });

  describe('registerAcademy', () => {
    const dto = {
      email: 'a@example.com',
      password: 'password',
      name: 'A',
      academy_name: 'Belta Academy',
    };

    it('hands over one file per field', async () => {
      const avatar = { originalname: 'avatar.png' } as Express.Multer.File;
      const logo = { originalname: 'logo.png' } as Express.Multer.File;
      iam.registerAcademy.mockResolvedValue(userRow());

      const result = await controller.registerAcademy(
        dto,
        { avatar: [avatar], academy_logo: [logo] },
        'ar',
      );

      expect(result).toBeInstanceOf(UserResponseDto);
      expect(iam.registerAcademy).toHaveBeenCalledWith(
        dto,
        { avatar, logo },
        'ar',
      );
    });

    it('accepts a body without files', async () => {
      iam.registerAcademy.mockResolvedValue(userRow());

      await controller.registerAcademy(dto, undefined, 'en');

      expect(iam.registerAcademy).toHaveBeenCalledWith(dto, {}, 'en');
    });
  });

  it('checkEmail delegates to the service', async () => {
    await controller.checkEmail({ email: 'a@example.com' });

    expect(iam.checkEmail).toHaveBeenCalledWith('a@example.com');
  });

  it.each(['register', 'registerAcademy', 'checkEmail'] as const)(
    '%s uses the sign-in rate limit',
    (method) => {
      expect(
        Reflect.getMetadata('THROTTLER:LIMITdefault', controller[method]),
      ).toBe(5);
    },
  );

  it('login delegates to the service and responds 200, not 201', () => {
    const { login } = controller;

    const decoratedStatus: number = Reflect.getMetadata('__httpCode__', login);

    expect(decoratedStatus).toBe(200);
  });

  it('login returns the tokens from the service', async () => {
    const dto = { email: 'a@example.com', password: 'password' };
    const tokens = {
      access_token: 'access',
      refresh_token: 'refresh',
      token_type: 'Bearer' as const,
      expires_in: 1800,
      refresh_expires_in: 604800,
    };
    iam.login.mockResolvedValue(tokens);

    await expect(controller.login(dto)).resolves.toEqual(tokens);
    expect(iam.login).toHaveBeenCalledWith(dto);
  });

  it('moderators/login delegates to loginModerator', async () => {
    const dto = { email: 'admin@example.com', password: 'password' };
    const tokens = {
      access_token: 'access',
      refresh_token: 'refresh',
      token_type: 'Bearer' as const,
      expires_in: 300,
      refresh_expires_in: 36000,
    };
    iam.loginModerator.mockResolvedValue(tokens);

    await expect(controller.loginModerator(dto)).resolves.toEqual(tokens);
    expect(iam.loginModerator).toHaveBeenCalledWith(dto);
  });

  it('refresh delegates to the service with the raw refresh token', async () => {
    const response = {
      access_token: 'new-access',
      refresh_token: 'new-refresh',
      token_type: 'Bearer' as const,
      expires_in: 1800,
      refresh_expires_in: 604800,
    };
    iam.refresh.mockResolvedValue(response);

    await expect(
      controller.refresh({ refresh_token: 'a-refresh-token' }),
    ).resolves.toEqual(response);
    expect(iam.refresh).toHaveBeenCalledWith('a-refresh-token');
  });

  it('logout delegates to the service and responds 204', async () => {
    const { logout } = controller;

    const decoratedStatus: number = Reflect.getMetadata('__httpCode__', logout);
    expect(decoratedStatus).toBe(204);

    iam.logout.mockResolvedValue(undefined);
    const user = {
      id: 'admin-1',
      email: 'admin@example.com',
      emailConfirmed: true,
      name: 'Admin',
      role: Role.admin,
      sid: 'sid-1',
      groupId: null,
      permissions: [],
    };

    await expect(controller.logout(user)).resolves.toBeUndefined();
    expect(iam.logout).toHaveBeenCalledWith(user);
  });

  it.each(['logout', 'changePassword', 'resendConfirmation'] as const)(
    '%s is open to an unconfirmed user',
    (method) => {
      expect(
        Reflect.getMetadata(AUTH_OPTIONS_KEY, controller[method]),
      ).toMatchObject({ ignore_email_confirmation: true });
    },
  );

  describe('email confirmation endpoints', () => {
    it.each(['confirmEmail', 'resendConfirmation'] as const)(
      '%s responds 204',
      (method) => {
        expect(Reflect.getMetadata('__httpCode__', controller[method])).toBe(
          204,
        );
      },
    );

    it('confirmEmail passes the token', async () => {
      await controller.confirmEmail({ token: 'a-token' });

      expect(iam.confirmEmail).toHaveBeenCalledWith('a-token');
    });

    it('resendConfirmation passes the caller and locale', async () => {
      const user = { id: 'user-1' } as RequestUser;

      await controller.resendConfirmation(user, 'ar');

      expect(iam.resendConfirmation).toHaveBeenCalledWith(user, 'ar');
    });
  });

  describe('password endpoints', () => {
    const tokens = {
      access_token: 'access',
      refresh_token: 'refresh',
      token_type: 'Bearer' as const,
      expires_in: 1800,
      refresh_expires_in: 604800,
    };

    it.each([
      ['forgotPassword', 204],
      ['resetPassword', 200],
      ['changePassword', 200],
    ] as const)('%s responds %d and is throttled', (method, status) => {
      const handler = controller[method];

      expect(Reflect.getMetadata('__httpCode__', handler)).toBe(status);
      expect(Reflect.getMetadata('THROTTLER:LIMITdefault', handler)).toBe(5);
      expect(Reflect.getMetadata('THROTTLER:TTLdefault', handler)).toBe(60_000);
    });

    it('forgotPassword hands over the email and locale and returns nothing', () => {
      expect(
        controller.forgotPassword({ email: 'a@example.com' }, 'ar'),
      ).toBeUndefined();
      expect(iam.forgotPassword).toHaveBeenCalledWith('a@example.com', 'ar');
    });

    it('resetPassword returns the tokens', async () => {
      const dto = {
        token: 'a-token',
        new_password: 'new-password',
        logout_other_sessions: true,
      };
      iam.resetPassword.mockResolvedValue(tokens);

      await expect(controller.resetPassword(dto)).resolves.toEqual(tokens);
      expect(iam.resetPassword).toHaveBeenCalledWith(dto);
    });

    it('changePassword passes the caller and returns the tokens', async () => {
      const dto = {
        old_password: 'old-password',
        new_password: 'new-password',
        logout_other_sessions: false,
      };
      const user = { id: 'user-1', sid: 'sid-1' } as RequestUser;
      iam.changePassword.mockResolvedValue(tokens);

      await expect(controller.changePassword(user, dto)).resolves.toEqual(
        tokens,
      );
      expect(iam.changePassword).toHaveBeenCalledWith(user, dto);
    });
  });
});
