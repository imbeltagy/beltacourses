import { Logger } from '@nestjs/common';
import { errorWith } from '../helpers/error-with';
import { invitationWithAcademyRow, userRow } from '../helpers/rows';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { Role } from '../../src/iam/prisma/generated/client';
import { IamFacade } from '../../src/iam/iam.facade';
import type { SessionService } from '../../src/iam/modules/auth/session.service';
import type { EmailConfirmationService } from '../../src/iam/modules/auth/email-confirmation.service';
import type { PasswordResetService } from '../../src/iam/modules/auth/password-reset.service';
import type { PasswordService } from '../../src/iam/modules/auth/password.service';
import type { AuthService } from '../../src/iam/modules/auth/auth.service';
import type { UserService } from '../../src/iam/modules/user/user.service';
import type { RequestUser } from '../../src/iam/types/auth.types';
import type { GroupsService } from '../../src/iam/modules/groups/groups.service';
import type { AccountEmailsService } from '../../src/email/account-emails.service';

const user = (overrides: Partial<Record<string, unknown>> = {}) => ({
  ...userRow(),
  ...overrides,
});

describe('IamFacade', () => {
  let facade: IamFacade;
  let authService: {
    login: jest.Mock;
    startSession: jest.Mock;
    verifyPassword: jest.Mock;
    verifyRefreshToken: jest.Mock;
    refresh: jest.Mock;
    logout: jest.Mock;
  };
  let passwordService: { hash: jest.Mock; compare: jest.Mock };
  let passwordResetService: {
    issueToken: jest.Mock;
    verifyToken: jest.Mock;
    assertUsable: jest.Mock;
    consume: jest.Mock;
    cancelToken: jest.Mock;
    startEmailCooldown: jest.Mock;
  };
  let emailConfirmationService: {
    issueToken: jest.Mock;
    verifyToken: jest.Mock;
    startEmailCooldown: jest.Mock;
    clearEmailCooldown: jest.Mock;
  };
  let sessionService: {
    remove: jest.Mock;
    removeAllForUser: jest.Mock;
    removeAllForUsers: jest.Mock;
  };
  let userService: {
    create: jest.Mock;
    createAcademyOwner: jest.Mock;
    createInvited: jest.Mock;
    assertEmailIsFree: jest.Mock;
    findById: jest.Mock;
    findDetails: jest.Mock;
    findByEmailWithPassword: jest.Mock;
    list: jest.Mock;
    update: jest.Mock;
    softDelete: jest.Mock;
    setGroup: jest.Mock;
    updatePassword: jest.Mock;
    resetPassword: jest.Mock;
    confirmEmail: jest.Mock;
    findIdsByGroup: jest.Mock;
  };
  let groupsService: {
    findById: jest.Mock;
    findPermissions: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
  let accountEmails: {
    sendAccountCreated: jest.Mock;
    sendPasswordReset: jest.Mock;
    sendEmailConfirmation: jest.Mock;
  };

  beforeEach(() => {
    authService = {
      login: jest.fn(),
      startSession: jest.fn().mockResolvedValue({ access_token: 'new' }),
      verifyPassword: jest.fn().mockResolvedValue(undefined),
      verifyRefreshToken: jest.fn(),
      refresh: jest.fn(),
      logout: jest.fn(),
    };
    passwordService = {
      hash: jest.fn().mockResolvedValue('hashed-value'),
      compare: jest.fn(),
    };
    passwordResetService = {
      issueToken: jest.fn().mockResolvedValue('a-reset-token'),
      verifyToken: jest.fn(),
      assertUsable: jest.fn().mockResolvedValue(undefined),
      consume: jest.fn().mockResolvedValue(undefined),
      cancelToken: jest.fn().mockResolvedValue(undefined),
      startEmailCooldown: jest.fn().mockResolvedValue(true),
    };
    emailConfirmationService = {
      issueToken: jest.fn().mockResolvedValue('a-confirmation-token'),
      verifyToken: jest.fn(),
      startEmailCooldown: jest.fn().mockResolvedValue(true),
      clearEmailCooldown: jest.fn().mockResolvedValue(undefined),
    };
    sessionService = {
      remove: jest.fn().mockResolvedValue(undefined),
      removeAllForUser: jest.fn().mockResolvedValue(0),
      removeAllForUsers: jest.fn().mockResolvedValue(undefined),
    };
    userService = {
      create: jest.fn(),
      createAcademyOwner: jest.fn(),
      createInvited: jest.fn(),
      assertEmailIsFree: jest.fn(),
      findById: jest.fn(),
      findDetails: jest.fn(),
      findByEmailWithPassword: jest.fn(),
      list: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
      setGroup: jest.fn(),
      updatePassword: jest.fn(),
      resetPassword: jest.fn(),
      confirmEmail: jest.fn(),
      findIdsByGroup: jest.fn().mockResolvedValue([]),
    };
    groupsService = {
      findById: jest.fn().mockResolvedValue({ id: 'group-1' }),
      findPermissions: jest.fn().mockResolvedValue(['users:read']),
      update: jest.fn().mockResolvedValue({ id: 'group-1' }),
      delete: jest.fn().mockResolvedValue(undefined),
    };
    accountEmails = {
      sendAccountCreated: jest.fn().mockResolvedValue(undefined),
      sendPasswordReset: jest.fn().mockResolvedValue(undefined),
      sendEmailConfirmation: jest.fn().mockResolvedValue(true),
    };

    facade = new IamFacade(
      authService as unknown as AuthService,
      passwordService as unknown as PasswordService,
      passwordResetService as unknown as PasswordResetService,
      emailConfirmationService as unknown as EmailConfirmationService,
      sessionService as unknown as SessionService,
      userService as unknown as UserService,
      groupsService as unknown as GroupsService,
      accountEmails as unknown as AccountEmailsService,
    );
  });

  describe('register', () => {
    const dto = {
      email: 'a@example.com',
      password: 'plaintext-password',
      name: 'A',
      role: Role.teacher,
    };

    beforeEach(() => {
      userService.create.mockResolvedValue(user());
    });

    it('hands UserService the hash, never the plaintext password', async () => {
      await facade.register(dto, undefined, 'en');

      expect(passwordService.hash).toHaveBeenCalledWith('plaintext-password');
      expect(JSON.stringify(userService.create.mock.calls)).not.toContain(
        'plaintext-password',
      );
    });

    it('passes the chosen role and the avatar file to UserService', async () => {
      const avatar = { originalname: 'avatar.png' } as Express.Multer.File;

      await facade.register(dto, avatar, 'en');

      expect(userService.create).toHaveBeenCalledWith(
        { email: 'a@example.com', name: 'A', role: Role.teacher },
        'hashed-value',
        { file: avatar },
      );
    });

    it('emails a confirmation link in the given locale and starts the cooldown', async () => {
      await expect(facade.register(dto, undefined, 'ar')).resolves.toEqual(
        user(),
      );

      expect(emailConfirmationService.startEmailCooldown).toHaveBeenCalledWith(
        'user-1',
      );
      expect(emailConfirmationService.issueToken).toHaveBeenCalledWith(user());
      expect(accountEmails.sendEmailConfirmation).toHaveBeenCalledWith(
        user(),
        'a-confirmation-token',
        'ar',
      );
      expect(accountEmails.sendAccountCreated).not.toHaveBeenCalled();
    });

    it('still succeeds when the link cannot be issued', async () => {
      jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
      emailConfirmationService.issueToken.mockRejectedValue(
        new Error('redis down'),
      );

      await expect(facade.register(dto, undefined, 'en')).resolves.toEqual(
        user(),
      );
    });
  });

  describe('registerAcademy', () => {
    const dto = {
      email: 'a@example.com',
      password: 'plaintext-password',
      name: 'A',
      academy_name: 'Belta Academy',
      academy_description: 'About',
    };

    beforeEach(() => {
      userService.createAcademyOwner.mockResolvedValue(user());
    });

    it('creates the owner with the hash, the academy and both files', async () => {
      const avatar = { originalname: 'avatar.png' } as Express.Multer.File;
      const logo = { originalname: 'logo.png' } as Express.Multer.File;

      await expect(
        facade.registerAcademy(dto, { avatar, logo }, 'en'),
      ).resolves.toEqual(user());

      expect(userService.createAcademyOwner).toHaveBeenCalledWith(
        { email: 'a@example.com', name: 'A' },
        'hashed-value',
        { name: 'Belta Academy', description: 'About', logo: { file: logo } },
        { file: avatar },
      );
    });

    it('emails a confirmation link like a normal sign-up', async () => {
      await facade.registerAcademy(dto, {}, 'ar');

      expect(accountEmails.sendEmailConfirmation).toHaveBeenCalledWith(
        user(),
        'a-confirmation-token',
        'ar',
      );
    });
  });

  it('registerInvited creates the account with the hash and emails nothing', async () => {
    const invitation = invitationWithAcademyRow();
    const avatar = { originalname: 'avatar.png' } as Express.Multer.File;
    userService.createInvited.mockResolvedValue(user());

    await expect(
      facade.registerInvited(
        invitation,
        { name: 'A', password: 'plaintext-password' },
        avatar,
      ),
    ).resolves.toEqual(user());

    expect(userService.createInvited).toHaveBeenCalledWith(
      invitation,
      { name: 'A', hashedPassword: 'hashed-value' },
      { file: avatar },
    );
    expect(accountEmails.sendEmailConfirmation).not.toHaveBeenCalled();
  });

  it('checkEmail reports a used email', async () => {
    userService.assertEmailIsFree.mockRejectedValue(
      new AppException(ErrorCode.EMAIL_ALREADY_EXISTS),
    );

    await expect(facade.checkEmail('a@example.com')).rejects.toThrow(
      errorWith(ErrorCode.EMAIL_ALREADY_EXISTS),
    );
    expect(userService.assertEmailIsFree).toHaveBeenCalledWith('a@example.com');
  });

  describe('confirmEmail', () => {
    beforeEach(() => {
      emailConfirmationService.verifyToken.mockResolvedValue({
        userId: 'user-1',
        email: 'j@x.com',
      });
    });

    it('confirms the address the token was sent to', async () => {
      userService.confirmEmail.mockResolvedValue(true);

      await expect(facade.confirmEmail('a-token')).resolves.toBeUndefined();
      expect(emailConfirmationService.verifyToken).toHaveBeenCalledWith(
        'a-token',
      );
      expect(userService.confirmEmail).toHaveBeenCalledWith(
        'user-1',
        'j@x.com',
      );
    });

    it('rejects when the user was deleted or has another email', async () => {
      userService.confirmEmail.mockResolvedValue(false);

      await expect(facade.confirmEmail('a-token')).rejects.toThrow(
        errorWith(ErrorCode.INVALID_CONFIRMATION_TOKEN),
      );
    });

    it('writes nothing for a bad token', async () => {
      emailConfirmationService.verifyToken.mockRejectedValue(
        new AppException(ErrorCode.INVALID_CONFIRMATION_TOKEN),
      );

      await expect(facade.confirmEmail('a-token')).rejects.toThrow(
        errorWith(ErrorCode.INVALID_CONFIRMATION_TOKEN),
      );
      expect(userService.confirmEmail).not.toHaveBeenCalled();
    });
  });

  describe('resendConfirmation', () => {
    const caller = { id: 'user-1' } as RequestUser;

    it('emails a new link in the given locale', async () => {
      userService.findById.mockResolvedValue(user());

      await facade.resendConfirmation(caller, 'ar');

      expect(accountEmails.sendEmailConfirmation).toHaveBeenCalledWith(
        user(),
        'a-confirmation-token',
        'ar',
      );
    });

    it('sends nothing to a confirmed user', async () => {
      userService.findById.mockResolvedValue(user({ confirmed: true }));

      await expect(
        facade.resendConfirmation(caller, 'en'),
      ).resolves.toBeUndefined();
      expect(
        emailConfirmationService.startEmailCooldown,
      ).not.toHaveBeenCalled();
      expect(accountEmails.sendEmailConfirmation).not.toHaveBeenCalled();
    });

    it('keeps the cooldown after a sent email', async () => {
      userService.findById.mockResolvedValue(user());

      await facade.resendConfirmation(caller, 'en');

      expect(
        emailConfirmationService.clearEmailCooldown,
      ).not.toHaveBeenCalled();
    });

    it('clears the cooldown when the email could not be sent', async () => {
      userService.findById.mockResolvedValue(user());
      accountEmails.sendEmailConfirmation.mockResolvedValue(false);

      await expect(
        facade.resendConfirmation(caller, 'en'),
      ).resolves.toBeUndefined();
      expect(emailConfirmationService.clearEmailCooldown).toHaveBeenCalledWith(
        'user-1',
      );
    });

    it('refuses within the cooldown', async () => {
      userService.findById.mockResolvedValue(user());
      emailConfirmationService.startEmailCooldown.mockResolvedValue(false);

      await expect(facade.resendConfirmation(caller, 'en')).rejects.toThrow(
        errorWith(ErrorCode.EMAIL_ALREADY_SENT),
      );
      expect(emailConfirmationService.issueToken).not.toHaveBeenCalled();
    });
  });

  describe('login / loginModerator', () => {
    const dto = { email: 'student@beltacourses.com', password: 'password' };

    it('checks the hash, loads the public profile and issues a client pair', async () => {
      userService.findByEmailWithPassword.mockResolvedValue({
        id: 'user-1',
        hashed_password: 'hashed',
      });
      const profile = user();
      userService.findById.mockResolvedValue(profile);
      authService.login.mockResolvedValue({ access_token: 'a' });

      await expect(facade.login(dto)).resolves.toEqual({ access_token: 'a' });
      expect(authService.verifyPassword).toHaveBeenCalledWith(
        'password',
        'hashed',
      );
      expect(authService.login).toHaveBeenCalledWith(profile, 'client', []);
    });

    it('loginModerator issues with the moderator flag', async () => {
      userService.findByEmailWithPassword.mockResolvedValue({
        id: 'admin-1',
        hashed_password: 'hashed',
      });
      const profile = user({ role: Role.admin, group_id: 'group-1' });
      userService.findById.mockResolvedValue(profile);
      authService.login.mockResolvedValue({ access_token: 'a' });

      await facade.loginModerator(dto);

      expect(authService.login).toHaveBeenCalledWith(profile, 'moderator', [
        'users:read',
      ]);
    });

    it('gives an admin with no group no permissions', async () => {
      userService.findByEmailWithPassword.mockResolvedValue({
        id: 'admin-1',
        hashed_password: 'hashed',
      });
      const profile = user({ role: Role.admin, group_id: null });
      userService.findById.mockResolvedValue(profile);

      await facade.loginModerator(dto);

      expect(groupsService.findPermissions).not.toHaveBeenCalled();
      expect(authService.login).toHaveBeenCalledWith(profile, 'moderator', []);
    });

    it('throws the same 401 for an unknown email', async () => {
      userService.findByEmailWithPassword.mockResolvedValue(null);

      await expect(facade.login(dto)).rejects.toThrow(
        errorWith(ErrorCode.INVALID_CREDENTIALS),
      );
      expect(authService.verifyPassword).not.toHaveBeenCalled();
    });

    it('refuses a password that was replaced while it was being checked', async () => {
      userService.findByEmailWithPassword.mockResolvedValue({
        id: 'user-1',
        hashed_password: 'old-hash',
      });
      userService.findById.mockResolvedValue(user());

      await expect(facade.login(dto)).rejects.toThrow(
        errorWith(ErrorCode.INVALID_CREDENTIALS),
      );
      expect(authService.login).not.toHaveBeenCalled();
    });

    it('stops at a wrong password without loading the profile', async () => {
      userService.findByEmailWithPassword.mockResolvedValue({
        id: 'user-1',
        hashed_password: 'hashed',
      });
      authService.verifyPassword.mockRejectedValue(
        new AppException(ErrorCode.INVALID_CREDENTIALS),
      );

      await expect(facade.login(dto)).rejects.toThrow(
        errorWith(ErrorCode.INVALID_CREDENTIALS),
      );
      expect(userService.findById).not.toHaveBeenCalled();
      expect(authService.login).not.toHaveBeenCalled();
    });
  });

  describe('refresh', () => {
    const claims = { sid: 'sid-1', userId: 'user-1' };

    it('loads the user and permissions, then hands over to AuthService', async () => {
      const profile = user({ role: Role.admin, group_id: 'group-1' });
      authService.verifyRefreshToken.mockReturnValue(claims);
      userService.findById.mockResolvedValue(profile);
      authService.refresh.mockResolvedValue({ access_token: 'new' });

      await expect(facade.refresh('a-refresh-token')).resolves.toEqual({
        access_token: 'new',
      });
      expect(userService.findById).toHaveBeenCalledWith('user-1');
      expect(groupsService.findPermissions).toHaveBeenCalledWith('group-1');
      expect(authService.refresh).toHaveBeenCalledWith(
        claims,
        'a-refresh-token',
        profile,
        ['users:read'],
      );
    });

    it('passes no permissions for a client', async () => {
      const profile = user();
      authService.verifyRefreshToken.mockReturnValue(claims);
      userService.findById.mockResolvedValue(profile);

      await facade.refresh('a-refresh-token');

      expect(groupsService.findPermissions).not.toHaveBeenCalled();
      expect(authService.refresh).toHaveBeenCalledWith(
        claims,
        'a-refresh-token',
        profile,
        [],
      );
    });

    it('removes the session and 401s a soft-deleted or unknown user', async () => {
      authService.verifyRefreshToken.mockReturnValue(claims);
      userService.findById.mockRejectedValue(
        new AppException(ErrorCode.USER_NOT_FOUND),
      );

      await expect(facade.refresh('a-refresh-token')).rejects.toThrow(
        errorWith(ErrorCode.UNAUTHORIZED),
      );
      expect(sessionService.remove).toHaveBeenCalledWith('sid-1', 'user-1');
      expect(authService.refresh).not.toHaveBeenCalled();
    });

    it('lets other lookup failures through', async () => {
      authService.verifyRefreshToken.mockReturnValue(claims);
      userService.findById.mockRejectedValue(new Error('db down'));

      await expect(facade.refresh('a-refresh-token')).rejects.toThrow(
        'db down',
      );
      expect(sessionService.remove).not.toHaveBeenCalled();
    });
  });

  describe('logout', () => {
    it('delegates to AuthService', async () => {
      authService.logout.mockResolvedValue(undefined);
      const principal = {
        id: 'admin-1',
        email: 'a@example.com',
        emailConfirmed: true,
        name: 'A',
        role: Role.admin,
        sid: 'sid-1',
        groupId: null,
        permissions: [],
      };

      await facade.logout(principal);

      expect(authService.logout).toHaveBeenCalledWith(principal);
    });
  });

  describe('forgotPassword', () => {
    const settle = () => new Promise((resolve) => setImmediate(resolve));

    it('emails a 30 minute link in the given locale', async () => {
      userService.findByEmailWithPassword.mockResolvedValue(user());

      facade.forgotPassword('student@beltacourses.com', 'ar');
      await settle();

      expect(passwordResetService.startEmailCooldown).toHaveBeenCalledWith(
        'user-1',
      );
      expect(passwordResetService.issueToken).toHaveBeenCalledWith(
        user(),
        30 * 60,
      );
      expect(accountEmails.sendPasswordReset).toHaveBeenCalledWith(
        user(),
        'a-reset-token',
        'ar',
      );
    });

    it('returns before the lookup finishes', () => {
      userService.findByEmailWithPassword.mockReturnValue(
        new Promise(() => {}),
      );

      expect(facade.forgotPassword('a@example.com', 'en')).toBeUndefined();
    });

    it('does nothing for an unknown email', async () => {
      userService.findByEmailWithPassword.mockResolvedValue(null);

      facade.forgotPassword('nobody@example.com', 'en');
      await settle();

      expect(passwordResetService.startEmailCooldown).not.toHaveBeenCalled();
      expect(accountEmails.sendPasswordReset).not.toHaveBeenCalled();
    });

    it('keeps the earlier link when the account was emailed a moment ago', async () => {
      userService.findByEmailWithPassword.mockResolvedValue(user());
      passwordResetService.startEmailCooldown.mockResolvedValue(false);

      facade.forgotPassword('student@beltacourses.com', 'en');
      await settle();

      expect(passwordResetService.issueToken).not.toHaveBeenCalled();
      expect(accountEmails.sendPasswordReset).not.toHaveBeenCalled();
    });

    it('logs a failure instead of throwing or leaving a rejection', async () => {
      const logged = jest
        .spyOn(Logger.prototype, 'error')
        .mockImplementation(() => {});
      userService.findByEmailWithPassword.mockRejectedValue(
        new Error('db down'),
      );

      expect(() => facade.forgotPassword('a@example.com', 'en')).not.toThrow();
      await settle();

      expect(logged).toHaveBeenCalledWith(expect.stringContaining('db down'));
    });
  });

  /** Records the order in which the given mocks are called. */
  const recordOrder = (mocks: Record<string, jest.Mock>): string[] => {
    const order: string[] = [];
    for (const [name, mock] of Object.entries(mocks)) {
      const original = mock.getMockImplementation();
      mock.mockImplementation((...args: unknown[]): unknown => {
        order.push(name);
        return original?.(...args);
      });
    }
    return order;
  };

  describe('resetPassword', () => {
    const claims = { sub: 'user-1', jti: 'jti-1' };
    const dto = {
      token: 'a-reset-token',
      new_password: 'new-password',
      logout_other_sessions: true,
    };

    beforeEach(() => {
      passwordResetService.verifyToken.mockReturnValue(claims);
      passwordService.compare.mockResolvedValue(false);
      userService.findById.mockResolvedValue(user());
      userService.resetPassword.mockResolvedValue(true);
    });

    it('checks, consumes, writes, ends the sessions, then starts a new one', async () => {
      const order = recordOrder({
        assertUsable: passwordResetService.assertUsable,
        compare: passwordService.compare,
        hash: passwordService.hash,
        consume: passwordResetService.consume,
        resetPassword: userService.resetPassword,
        removeAllForUser: sessionService.removeAllForUser,
        startSession: authService.startSession,
      });

      await expect(facade.resetPassword(dto)).resolves.toEqual({
        access_token: 'new',
      });

      expect(order).toEqual([
        'assertUsable',
        'compare',
        'hash',
        'consume',
        'resetPassword',
        'removeAllForUser',
        'startSession',
      ]);
      expect(userService.resetPassword).toHaveBeenCalledWith(
        user(),
        'hashed-value',
      );
    });

    it('leaves the other sessions alone when asked to', async () => {
      await facade.resetPassword({ ...dto, logout_other_sessions: false });

      expect(sessionService.removeAllForUser).not.toHaveBeenCalled();
      expect(authService.startSession).toHaveBeenCalled();
    });

    it('gives an admin the permissions of their group', async () => {
      const admin = user({ role: Role.admin, group_id: 'group-1' });
      userService.findById.mockResolvedValue(admin);

      await facade.resetPassword(dto);

      expect(authService.startSession).toHaveBeenCalledWith(admin, [
        'users:read',
      ]);
    });

    it('does not consume the token when the password is unchanged', async () => {
      passwordService.compare.mockResolvedValue(true);

      await expect(facade.resetPassword(dto)).rejects.toThrow(
        errorWith(ErrorCode.PASSWORD_UNCHANGED),
      );
      expect(passwordResetService.consume).not.toHaveBeenCalled();
      expect(userService.resetPassword).not.toHaveBeenCalled();
    });

    it('writes nothing when a parallel submit already used the token', async () => {
      passwordResetService.consume.mockRejectedValue(
        new AppException(ErrorCode.INVALID_RESET_TOKEN),
      );

      await expect(facade.resetPassword(dto)).rejects.toThrow(
        errorWith(ErrorCode.INVALID_RESET_TOKEN),
      );
      expect(userService.resetPassword).not.toHaveBeenCalled();
      expect(sessionService.removeAllForUser).not.toHaveBeenCalled();
    });

    it('starts no session when the password changed or the user was deleted meanwhile', async () => {
      userService.resetPassword.mockResolvedValue(false);

      await expect(facade.resetPassword(dto)).rejects.toThrow(
        errorWith(ErrorCode.INVALID_RESET_TOKEN),
      );
      expect(authService.startSession).not.toHaveBeenCalled();
    });

    it('reports a deleted user as an invalid token', async () => {
      userService.findById.mockRejectedValue(
        new AppException(ErrorCode.USER_NOT_FOUND),
      );

      await expect(facade.resetPassword(dto)).rejects.toThrow(
        errorWith(ErrorCode.INVALID_RESET_TOKEN),
      );
    });

    it('lets other lookup failures through', async () => {
      userService.findById.mockRejectedValue(new Error('db down'));

      await expect(facade.resetPassword(dto)).rejects.toThrow('db down');
    });
  });

  describe('changePassword', () => {
    const caller = { id: 'user-1', sid: 'sid-1' } as RequestUser;
    const dto = {
      old_password: 'old-password',
      new_password: 'new-password',
      logout_other_sessions: true,
    };

    beforeEach(() => {
      passwordService.compare.mockImplementation((plain: string) =>
        Promise.resolve(plain === 'old-password'),
      );
      userService.findById.mockResolvedValue(user());
      userService.updatePassword.mockResolvedValue(true);
    });

    it('ends the calling and other sessions before starting a new one', async () => {
      const order = recordOrder({
        cancelToken: passwordResetService.cancelToken,
        updatePassword: userService.updatePassword,
        remove: sessionService.remove,
        removeAllForUser: sessionService.removeAllForUser,
        startSession: authService.startSession,
      });

      await expect(facade.changePassword(caller, dto)).resolves.toEqual({
        access_token: 'new',
      });

      expect(order).toEqual([
        'cancelToken',
        'updatePassword',
        'remove',
        'removeAllForUser',
        'startSession',
      ]);
      expect(passwordResetService.cancelToken).toHaveBeenCalledWith('user-1');
      expect(sessionService.remove).toHaveBeenCalledWith('sid-1', 'user-1');
    });

    it('still replaces the calling session when the others stay', async () => {
      await facade.changePassword(caller, {
        ...dto,
        logout_other_sessions: false,
      });

      expect(sessionService.remove).toHaveBeenCalledWith('sid-1', 'user-1');
      expect(sessionService.removeAllForUser).not.toHaveBeenCalled();
    });

    it('rejects a wrong old password without writing', async () => {
      await expect(
        facade.changePassword(caller, { ...dto, old_password: 'wrong' }),
      ).rejects.toThrow(errorWith(ErrorCode.INCORRECT_PASSWORD));
      expect(passwordResetService.cancelToken).not.toHaveBeenCalled();
      expect(userService.updatePassword).not.toHaveBeenCalled();
      expect(sessionService.remove).not.toHaveBeenCalled();
    });

    it('keeps every session when a parallel reset replaced the old password', async () => {
      userService.updatePassword.mockResolvedValue(false);

      await expect(facade.changePassword(caller, dto)).rejects.toThrow(
        errorWith(ErrorCode.INCORRECT_PASSWORD),
      );
      expect(sessionService.remove).not.toHaveBeenCalled();
      expect(sessionService.removeAllForUser).not.toHaveBeenCalled();
      expect(authService.startSession).not.toHaveBeenCalled();
    });

    it('rejects an unchanged password without writing', async () => {
      await expect(
        facade.changePassword(caller, { ...dto, new_password: 'old-password' }),
      ).rejects.toThrow(errorWith(ErrorCode.PASSWORD_UNCHANGED));
      expect(passwordResetService.cancelToken).not.toHaveBeenCalled();
      expect(userService.updatePassword).not.toHaveBeenCalled();
      expect(sessionService.remove).not.toHaveBeenCalled();
    });
  });

  describe('createUser', () => {
    const dto = {
      email: 'student@beltacourses.com',
      name: 'Jane Doe',
      role: Role.student,
    } as never;

    it('creates the user with no password, then emails a 6 hour link in the given locale', async () => {
      userService.create.mockResolvedValue(user());

      await facade.createUser(dto, 'admin-1', 'ar');

      expect(userService.create).toHaveBeenCalledWith(dto, null, undefined);
      expect(passwordService.hash).not.toHaveBeenCalled();
      expect(passwordResetService.issueToken).toHaveBeenCalledWith(
        user(),
        6 * 60 * 60,
      );
      expect(accountEmails.sendAccountCreated).toHaveBeenCalledWith(
        user(),
        'a-reset-token',
        'ar',
      );
    });

    it('still succeeds when the link cannot be issued', async () => {
      const logged = jest
        .spyOn(Logger.prototype, 'error')
        .mockImplementation(() => {});
      userService.create.mockResolvedValue(user());
      passwordResetService.issueToken.mockRejectedValue(
        new Error('ECONNREFUSED'),
      );

      await expect(facade.createUser(dto, 'admin-1', 'en')).resolves.toEqual(
        user(),
      );
      expect(logged).toHaveBeenCalled();
    });

    it('sends no email when creating fails', async () => {
      userService.create.mockRejectedValue(
        new AppException(ErrorCode.EMAIL_ALREADY_EXISTS),
      );

      await expect(facade.createUser(dto, 'admin-1', 'en')).rejects.toThrow();
      expect(accountEmails.sendAccountCreated).not.toHaveBeenCalled();
    });
  });

  it('createUser takes the avatar as one the caller uploaded', async () => {
    userService.create.mockResolvedValue(user());

    await facade.createUser({ avatar_id: 'f' } as never, 'admin-1', 'en');

    expect(userService.create).toHaveBeenCalledWith({ avatar_id: 'f' }, null, {
      id: 'f',
      uploaderId: 'admin-1',
    });
  });

  describe('assignGroup', () => {
    it('404s an unknown user before checking the group', async () => {
      userService.findById.mockRejectedValue(
        new AppException(ErrorCode.USER_NOT_FOUND),
      );

      await expect(facade.assignGroup('unknown', 'group-1')).rejects.toThrow(
        errorWith(ErrorCode.USER_NOT_FOUND),
      );
      expect(groupsService.findById).not.toHaveBeenCalled();
      expect(sessionService.removeAllForUser).not.toHaveBeenCalled();
    });

    it('rejects a non-admin target with bad request', async () => {
      userService.findById.mockResolvedValue(user({ role: Role.teacher }));

      await expect(facade.assignGroup('user-1', 'group-1')).rejects.toThrow(
        errorWith(ErrorCode.ONLY_ADMIN_CAN_HAVE_GROUP),
      );
      expect(groupsService.findById).not.toHaveBeenCalled();
      expect(userService.setGroup).not.toHaveBeenCalled();
    });

    it('propagates an unknown group without writing', async () => {
      userService.findById.mockResolvedValue(user({ role: Role.admin }));
      groupsService.findById.mockRejectedValue(
        new AppException(ErrorCode.GROUP_NOT_FOUND),
      );

      await expect(facade.assignGroup('user-1', 'group-1')).rejects.toThrow(
        errorWith(ErrorCode.GROUP_NOT_FOUND),
      );
      expect(userService.setGroup).not.toHaveBeenCalled();
      expect(sessionService.removeAllForUser).not.toHaveBeenCalled();
    });

    it('links the group after checking it exists', async () => {
      userService.findById.mockResolvedValue(user({ role: Role.admin }));
      userService.setGroup.mockResolvedValue(user({ role: Role.admin }));

      await facade.assignGroup('user-1', 'group-1');

      expect(groupsService.findById).toHaveBeenCalledWith('group-1');
      expect(userService.setGroup).toHaveBeenCalledWith('user-1', 'group-1');
    });

    it('revokes sessions after the write, not before', async () => {
      userService.findById.mockResolvedValue(user({ role: Role.admin }));
      const callOrder: string[] = [];
      userService.setGroup.mockImplementation(() => {
        callOrder.push('setGroup');
        return Promise.resolve(user({ role: Role.admin }));
      });
      sessionService.removeAllForUser.mockImplementation(() => {
        callOrder.push('revokeAllSessions');
        return Promise.resolve(1);
      });

      await facade.assignGroup('user-1', 'group-1');

      expect(callOrder).toEqual(['setGroup', 'revokeAllSessions']);
    });

    it('propagates a session revocation failure', async () => {
      userService.findById.mockResolvedValue(user({ role: Role.admin }));
      userService.setGroup.mockResolvedValue(user({ role: Role.admin }));
      sessionService.removeAllForUser.mockRejectedValue(
        new Error('ECONNREFUSED'),
      );

      await expect(facade.assignGroup('user-1', 'group-1')).rejects.toThrow(
        'ECONNREFUSED',
      );
    });
  });

  describe('unassignGroup', () => {
    it('404s an unknown user without writing or revoking', async () => {
      userService.findById.mockRejectedValue(
        new AppException(ErrorCode.USER_NOT_FOUND),
      );

      await expect(facade.unassignGroup('unknown')).rejects.toThrow(
        errorWith(ErrorCode.USER_NOT_FOUND),
      );
      expect(userService.setGroup).not.toHaveBeenCalled();
      expect(sessionService.removeAllForUser).not.toHaveBeenCalled();
    });

    it('clears the group, then revokes the sessions', async () => {
      userService.findById.mockResolvedValue(user({ role: Role.admin }));
      const callOrder: string[] = [];
      userService.setGroup.mockImplementation(() => {
        callOrder.push('setGroup');
        return Promise.resolve(user());
      });
      sessionService.removeAllForUser.mockImplementation(() => {
        callOrder.push('revoke');
        return Promise.resolve(1);
      });

      await facade.unassignGroup('user-1');

      expect(userService.setGroup).toHaveBeenCalledWith('user-1', null);
      expect(sessionService.removeAllForUser).toHaveBeenCalledWith('user-1');
      expect(callOrder).toEqual(['setGroup', 'revoke']);
    });
  });

  describe('updateGroup', () => {
    it('revokes every member session when permissions are in the body', async () => {
      userService.findIdsByGroup.mockResolvedValue(['u1', 'u2']);

      await facade.updateGroup('group-1', {
        permissions: ['users:*'],
      } as never);

      expect(userService.findIdsByGroup).toHaveBeenCalledWith('group-1');
      expect(sessionService.removeAllForUsers).toHaveBeenCalledWith([
        'u1',
        'u2',
      ]);
    });

    it('revokes nothing when only name or description change', async () => {
      await facade.updateGroup('group-1', { name: 'Renamed' } as never);

      expect(groupsService.update).toHaveBeenCalled();
      expect(userService.findIdsByGroup).not.toHaveBeenCalled();
      expect(sessionService.removeAllForUsers).not.toHaveBeenCalled();
    });

    it('revokes nothing when the update fails', async () => {
      groupsService.update.mockRejectedValue(
        new AppException(ErrorCode.GROUP_NOT_FOUND),
      );

      await expect(
        facade.updateGroup('group-1', { permissions: ['users:*'] } as never),
      ).rejects.toThrow(errorWith(ErrorCode.GROUP_NOT_FOUND));
      expect(sessionService.removeAllForUsers).not.toHaveBeenCalled();
    });
  });

  describe('deleteGroup', () => {
    it('reads members before the delete, revokes after', async () => {
      const callOrder: string[] = [];
      userService.findIdsByGroup.mockImplementation(() => {
        callOrder.push('findIds');
        return Promise.resolve(['u1']);
      });
      groupsService.delete.mockImplementation(() => {
        callOrder.push('delete');
        return Promise.resolve();
      });
      sessionService.removeAllForUsers.mockImplementation(() => {
        callOrder.push('revoke');
        return Promise.resolve();
      });

      await facade.deleteGroup('group-1');

      expect(callOrder).toEqual(['findIds', 'delete', 'revoke']);
      expect(sessionService.removeAllForUsers).toHaveBeenCalledWith(['u1']);
    });

    it('revokes nothing when the group is unknown', async () => {
      groupsService.delete.mockRejectedValue(
        new AppException(ErrorCode.GROUP_NOT_FOUND),
      );

      await expect(facade.deleteGroup('group-1')).rejects.toThrow(
        errorWith(ErrorCode.GROUP_NOT_FOUND),
      );
      expect(sessionService.removeAllForUsers).not.toHaveBeenCalled();
    });
  });

  describe('academies of a user', () => {
    const caller = (role: Role, permissions: string[] = []) =>
      ({ id: 'caller', role, permissions }) as RequestUser;
    const memberships = [{ id: 'member-1' }];
    const query = { page: 1, limit: 20, academy_id: 'academy-1' };

    beforeEach(() => {
      userService.findDetails.mockResolvedValue(
        user({ academy_memberships: memberships }),
      );
    });

    it.each([
      ['a client asking about themselves', caller(Role.student)],
      ['super_admin', caller(Role.super_admin)],
      ['an admin who can', caller(Role.admin, ['academies:read'])],
    ])('are visible to %s', async (_, asker) => {
      await expect(facade.getUser('user-1', asker)).resolves.toMatchObject({
        academy_memberships: memberships,
      });

      await facade.listUsers(query, asker);
      expect(userService.list).toHaveBeenCalledWith(query);
    });

    it('are hidden from an admin without academies:read', async () => {
      const asker = caller(Role.admin, ['users:*']);

      await expect(facade.getUser('user-1', asker)).resolves.toMatchObject({
        academy_memberships: null,
      });

      await facade.listUsers(query, asker);
      expect(userService.list).toHaveBeenCalledWith({
        page: 1,
        limit: 20,
        academy_id: undefined,
      });
    });
  });

  describe('deleteUser', () => {
    it('soft-deletes, then revokes every session of the user', async () => {
      const callOrder: string[] = [];
      userService.softDelete.mockImplementation(() => {
        callOrder.push('softDelete');
        return Promise.resolve();
      });
      sessionService.removeAllForUser.mockImplementation(() => {
        callOrder.push('revoke');
        return Promise.resolve(1);
      });

      await facade.deleteUser('user-1');

      expect(callOrder).toEqual(['softDelete', 'revoke']);
      expect(sessionService.removeAllForUser).toHaveBeenCalledWith('user-1');
    });

    it('cancels an emailed reset link, which would work again if the email is re-registered', async () => {
      await facade.deleteUser('user-1');

      expect(passwordResetService.cancelToken).toHaveBeenCalledWith('user-1');
    });

    it('revokes nothing when the user is unknown', async () => {
      userService.softDelete.mockRejectedValue(
        new AppException(ErrorCode.USER_NOT_FOUND),
      );

      await expect(facade.deleteUser('x')).rejects.toThrow(
        errorWith(ErrorCode.USER_NOT_FOUND),
      );
      expect(sessionService.removeAllForUser).not.toHaveBeenCalled();
    });
  });
});
