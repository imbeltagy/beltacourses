import type { OutboxService } from '../../../../src/events/outbox.service';
import { errorWith } from '../../../helpers/error-with';
import { invitationRow, userRow } from '../../../helpers/rows';
import { AppException, ErrorCode } from '@repo/backend/errors';
import { Role } from '../../../../src/iam/prisma/generated/client';
import { UserRepository } from '../../../../src/iam/modules/user/user.repository';
import { UserService } from '../../../../src/iam/modules/user/user.service';
import { StorageFacade } from '../../../../src/storage/storage.facade';

// Loose overrides: tests pass partial relations (e.g. an avatar with only id + url).
const user = (overrides: Partial<Record<string, unknown>> = {}) => ({
  ...userRow(),
  ...overrides,
});

const avatarFile = () => ({
  file: {
    buffer: Buffer.from('avatar'),
    originalname: 'avatar.png',
    size: 1024,
  },
});

const linked = (...file_ids: string[]) => ({
  name: 'files.linked',
  payload: { file_ids },
});
const released = (...file_ids: string[]) => ({
  name: 'files.released',
  payload: { file_ids },
});

describe('UserService', () => {
  let service: UserService;
  let repository: {
    create: jest.Mock;
    createInvited: jest.Mock;
    findById: jest.Mock;
    findDetails: jest.Mock;
    ownsAcademy: jest.Mock;
    findIdByEmail: jest.Mock;
    findByEmailWithPassword: jest.Mock;
    findMany: jest.Mock;
    update: jest.Mock;
    changeRole: jest.Mock;
    restore: jest.Mock;
    updatePassword: jest.Mock;
    confirmEmail: jest.Mock;
    softDelete: jest.Mock;
    findIdsByGroup: jest.Mock;
    findPublicProfiles: jest.Mock;
    countPublicProfiles: jest.Mock;
  };
  let outbox: { deliver: jest.Mock };
  /** What the save claims and uploads. */
  let claims: { upload: jest.Mock; image: jest.Mock };
  let storage: { saving: jest.Mock };

  beforeEach(() => {
    repository = {
      findPublicProfiles: jest.fn().mockResolvedValue([]),
      countPublicProfiles: jest.fn().mockResolvedValue(7),
      create: jest.fn(),
      createInvited: jest.fn(),
      findById: jest.fn(),
      findDetails: jest.fn(),
      ownsAcademy: jest.fn().mockResolvedValue(false),
      findIdByEmail: jest.fn(),
      findByEmailWithPassword: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      changeRole: jest.fn(),
      restore: jest.fn(),
      updatePassword: jest.fn(),
      confirmEmail: jest.fn(),
      softDelete: jest.fn(),
      findIdsByGroup: jest.fn(),
    };
    outbox = { deliver: jest.fn() };
    claims = { upload: jest.fn(), image: jest.fn() };
    storage = {
      saving: jest.fn((save: (c: unknown) => unknown) => save(claims)),
    };
    service = new UserService(
      repository as unknown as UserRepository,
      storage as unknown as StorageFacade,
      outbox as unknown as OutboxService,
    );
  });

  describe('create', () => {
    const input = {
      email: 'student@beltacourses.com',
      name: 'Jane Doe',
      role: Role.student,
    };

    it.each([
      ['a new', null],
      ['a re-created', { id: 'user-1', deleted_at: new Date() }],
    ])('stores %s account as unconfirmed', async (_, existing) => {
      repository.findIdByEmail.mockResolvedValue(existing);
      repository.create.mockResolvedValue(user());
      repository.restore.mockResolvedValue(user());

      await service.create({ ...input, confirmed: true } as never, null);

      const write = existing ? repository.restore : repository.create;
      expect(write).toHaveBeenCalledTimes(1);
      expect((write.mock.calls[0] as unknown[]).at(-2)).toMatchObject({
        confirmed: false,
      });
    });

    // The row keeps its hash; UserResponseDto's @Expose list is what drops it.
    it('stores the given hash', async () => {
      repository.findIdByEmail.mockResolvedValue(null);
      repository.create.mockResolvedValue(user());

      await service.create(input, 'hashed-value');

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ hashed_password: 'hashed-value' }),
        [],
      );
    });

    it('stores null for an account that has no password yet', async () => {
      repository.findIdByEmail.mockResolvedValue(null);
      repository.create.mockResolvedValue(user());

      await service.create(input, null);

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ hashed_password: null }),
        [],
      );
    });

    it('throws 409 when the email is already taken', async () => {
      repository.findIdByEmail.mockResolvedValue({ id: 'other-user' });

      await expect(service.create(input, 'hashed-value')).rejects.toThrow(
        errorWith(ErrorCode.EMAIL_ALREADY_EXISTS),
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('uploads the avatar file and attaches it when provided', async () => {
      repository.findIdByEmail.mockResolvedValue(null);
      claims.upload.mockResolvedValue({ id: 'file-1', url: 'url' });
      repository.create.mockResolvedValue(
        user({ avatar: { id: 'file-1', url: 'url' } }),
      );

      await service.create(input, 'hashed-value', avatarFile());

      expect(claims.upload).toHaveBeenCalledWith(avatarFile().file);
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ avatar_id: 'file-1', avatar_url: 'url' }),
        [linked('file-1')],
      );
      expect(outbox.deliver).toHaveBeenCalled();
    });

    it('takes an image the caller uploaded by its id', async () => {
      repository.findIdByEmail.mockResolvedValue(null);
      claims.image.mockResolvedValue({ id: 'file-1', url: 'url' });
      repository.create.mockResolvedValue(user());

      await service.create(input, null, { id: 'file-1', uploaderId: 'admin' });

      expect(claims.image).toHaveBeenCalledWith(
        { userId: 'admin', purpose: 'avatar' },
        'file-1',
      );
      expect(claims.upload).not.toHaveBeenCalled();
    });

    it('writes nothing while the upload service is unavailable', async () => {
      repository.findIdByEmail.mockResolvedValue(null);
      claims.upload.mockRejectedValue(
        new AppException(ErrorCode.UPLOAD_SERVICE_UNAVAILABLE),
      );

      await expect(service.create(input, 'hash', avatarFile())).rejects.toThrow(
        errorWith(ErrorCode.UPLOAD_SERVICE_UNAVAILABLE),
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('does not upload anything when no avatar is provided', async () => {
      repository.findIdByEmail.mockResolvedValue(null);
      repository.create.mockResolvedValue(user());

      await service.create(input, 'hashed-value');

      expect(claims.upload).not.toHaveBeenCalled();
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ avatar_id: null }),
        [],
      );
    });

    it('fails the save that uploaded the avatar', async () => {
      repository.findIdByEmail.mockResolvedValue(null);
      claims.upload.mockResolvedValue({ id: 'file-1', url: 'url' });
      repository.create.mockRejectedValue(new Error('unique constraint'));

      await expect(
        service.create(input, 'hashed-value', avatarFile()),
      ).rejects.toThrow('unique constraint');
    });

    it('refuses the email when another sign-up took it first', async () => {
      repository.findIdByEmail.mockResolvedValue(null);
      claims.upload.mockResolvedValue({ id: 'file-1', url: 'url' });
      repository.create.mockResolvedValue(null);

      await expect(service.create(input, 'hash', avatarFile())).rejects.toThrow(
        errorWith(ErrorCode.EMAIL_ALREADY_EXISTS),
      );
    });

    describe('when the email belongs to a soft-deleted user', () => {
      const deleted = user({
        id: 'deleted-user',
        hashed_password: 'old-hash',
        bio: 'old bio',
        gender: 'male',
        date_of_birth: new Date('1990-01-01'),
        avatar_id: 'old-file',
        group_id: 'group-1',
        deleted_at: new Date('2026-08-02'),
      });

      beforeEach(() => {
        repository.findIdByEmail.mockResolvedValue(deleted);
        repository.restore.mockResolvedValue(user());
      });

      it('restores the row with the new hash', async () => {
        await service.create(input, 'hashed-value');

        expect(repository.create).not.toHaveBeenCalled();
        expect(repository.restore).toHaveBeenCalledWith(
          'deleted-user',
          expect.objectContaining({
            hashed_password: 'hashed-value',
          }),
          [released('old-file')],
        );
      });

      it('refuses the email when another sign-up reused the row first', async () => {
        repository.restore.mockResolvedValue(null);
        claims.upload.mockResolvedValue({
          id: 'file-1',
          url: 'url',
        });

        await expect(
          service.create(input, 'hashed-value', avatarFile()),
        ).rejects.toThrow(errorWith(ErrorCode.EMAIL_ALREADY_EXISTS));
      });

      it('drops the old hash when the new account has no password', async () => {
        await service.create(input, null);

        expect(repository.restore).toHaveBeenCalledWith(
          'deleted-user',
          expect.objectContaining({ hashed_password: null }),
          expect.any(Array),
        );
      });

      it('clears profile fields the new account did not provide', async () => {
        await service.create(input, 'hashed-value');

        expect(repository.restore).toHaveBeenCalledWith(
          'deleted-user',
          expect.objectContaining({
            bio: null,
            gender: null,
            date_of_birth: null,
            avatar_id: null,
          }),
          [released('old-file')],
        );
      });

      it('stores the profile fields it was given', async () => {
        claims.upload.mockResolvedValue({
          id: 'file-1',
          url: 'url',
        });

        await service.create(
          { ...input, bio: 'new bio', date_of_birth: '1995-06-20' },
          'hashed-value',
          avatarFile(),
        );

        expect(repository.restore).toHaveBeenCalledWith(
          'deleted-user',
          expect.objectContaining({
            bio: 'new bio',
            date_of_birth: new Date('1995-06-20'),
            avatar_id: 'file-1',
          }),
          [linked('file-1'), released('old-file')],
        );
      });

      it('delivers nothing when the write fails', async () => {
        repository.restore.mockRejectedValue(new Error('db down'));

        await expect(service.create(input, 'hashed-value')).rejects.toThrow(
          'db down',
        );
        expect(outbox.deliver).not.toHaveBeenCalled();
      });
    });
  });

  describe('createInvited', () => {
    const profile = { name: 'Jane', hashedPassword: 'hash' };

    beforeEach(() => {
      repository.createInvited.mockResolvedValue(user());
      claims.upload.mockResolvedValue({ id: 'avatar-id', url: 'url' });
    });

    it.each([
      ['teacher', Role.teacher, null, undefined],
      [
        'academy_moderator',
        Role.academy_moderator,
        user({ id: 'deleted-user', deleted_at: new Date() }),
        'deleted-user',
      ],
    ] as const)(
      'creates a confirmed account for an invited %s',
      async (invitedRole, role, existing, deletedId) => {
        repository.findIdByEmail.mockResolvedValue(existing);
        const invitation = invitationRow({ role: invitedRole });

        await service.createInvited(invitation, profile);

        expect(repository.createInvited).toHaveBeenCalledWith(
          expect.objectContaining({
            email: invitation.email,
            name: 'Jane',
            hashed_password: 'hash',
            role,
            confirmed: true,
            bio: null,
          }),
          [],
          invitation,
          deletedId,
        );
      },
    );

    it('fails the save of an invitation that was just answered', async () => {
      repository.findIdByEmail.mockResolvedValue(null);
      repository.createInvited.mockRejectedValue(
        new AppException(ErrorCode.INVALID_INVITATION_TOKEN),
      );

      await expect(
        service.createInvited(invitationRow(), profile, avatarFile()),
      ).rejects.toThrow(errorWith(ErrorCode.INVALID_INVITATION_TOKEN));
    });
  });

  describe('createAcademyOwner', () => {
    const input = { email: 'owner@beltacourses.com', name: 'Owner' };
    const logo = () => ({
      file: { ...avatarFile().file, originalname: 'logo.png' },
    });
    const academy = () => ({
      name: 'Belta Academy',
      description: 'About',
      logo: logo(),
    });
    const membership = {
      create: {
        role: 'owner',
        academy: {
          create: {
            name: 'Belta Academy',
            description: 'About',
            logo_id: 'logo-id',
            logo_url: 'url',
          },
        },
      },
    };

    beforeEach(() => {
      repository.findIdByEmail.mockResolvedValue(null);
      repository.create.mockResolvedValue(user());
      repository.restore.mockResolvedValue(user());
      claims.upload.mockImplementation(
        ({ originalname }: { originalname: string }) =>
          Promise.resolve({
            id: originalname === 'logo.png' ? 'logo-id' : 'avatar-id',
            url: 'url',
          }),
      );
    });

    it('writes the academy moderator, the academy and the ownership at once', async () => {
      await service.createAcademyOwner(input, 'hash', academy(), avatarFile());

      expect(repository.create).toHaveBeenCalledTimes(1);
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          ...input,
          hashed_password: 'hash',
          role: Role.academy_moderator,
          confirmed: false,
          avatar_id: 'avatar-id',
          academy_memberships: membership,
        }),
        [linked('avatar-id', 'logo-id')],
      );
    });

    it('reuses the row of a deleted account', async () => {
      repository.findIdByEmail.mockResolvedValue(
        user({ id: 'deleted-user', deleted_at: new Date() }),
      );

      await service.createAcademyOwner(input, 'hash', academy());

      expect(repository.create).not.toHaveBeenCalled();
      expect(repository.restore).toHaveBeenCalledWith(
        'deleted-user',
        expect.objectContaining({
          role: Role.academy_moderator,
          academy_memberships: membership,
        }),
        [linked('logo-id')],
      );
    });

    it('refuses a used email before uploading', async () => {
      repository.findIdByEmail.mockResolvedValue(user());

      await expect(
        service.createAcademyOwner(input, 'hash', academy()),
      ).rejects.toThrow(errorWith(ErrorCode.EMAIL_ALREADY_EXISTS));
      expect(claims.upload).not.toHaveBeenCalled();
    });

    it('fails the save that uploaded both files', async () => {
      repository.create.mockRejectedValue(new Error('db down'));

      await expect(
        service.createAcademyOwner(input, 'hash', academy(), avatarFile()),
      ).rejects.toThrow('db down');
    });

    it('writes nothing when the logo cannot be uploaded', async () => {
      claims.upload
        .mockResolvedValueOnce({ id: 'avatar-id', url: 'url' })
        .mockRejectedValueOnce(new Error('s3 down'));

      await expect(
        service.createAcademyOwner(input, 'hash', academy(), avatarFile()),
      ).rejects.toThrow('s3 down');
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  describe('assertEmailIsFree', () => {
    it.each([
      ['an unknown email', null],
      ['the email of a deleted account', user({ deleted_at: new Date() })],
    ])('accepts %s', async (_, existing) => {
      repository.findIdByEmail.mockResolvedValue(existing);

      await expect(
        service.assertEmailIsFree('a@x.com'),
      ).resolves.toBeUndefined();
    });

    it('refuses the email of a live account', async () => {
      repository.findIdByEmail.mockResolvedValue(user());

      await expect(service.assertEmailIsFree('a@x.com')).rejects.toThrow(
        errorWith(ErrorCode.EMAIL_ALREADY_EXISTS),
      );
    });
  });

  describe('findById', () => {
    it('throws 404 when the user is missing or soft-deleted', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.findById('unknown')).rejects.toThrow(
        errorWith(ErrorCode.USER_NOT_FOUND),
      );
    });

    it('returns the user when found', async () => {
      const row = user();
      repository.findById.mockResolvedValue(row);

      await expect(service.findById('user-1')).resolves.toBe(row);
    });
  });

  describe('findDetails', () => {
    it('returns the user with their memberships', async () => {
      const row = user({ academy_memberships: [] });
      repository.findDetails.mockResolvedValue(row);

      await expect(service.findDetails('user-1')).resolves.toBe(row);
    });

    it('throws 404 when the user is missing', async () => {
      repository.findDetails.mockResolvedValue(null);

      await expect(service.findDetails('unknown')).rejects.toThrow(
        errorWith(ErrorCode.USER_NOT_FOUND),
      );
    });
  });

  describe('update', () => {
    const newImage = { id: 'new-file', url: 'url' };

    it.each([Role.student, Role.teacher] as const)(
      'turns an academy moderator into a %s',
      async (role) => {
        repository.findById.mockResolvedValue(
          user({ role: Role.academy_moderator }),
        );
        repository.changeRole.mockResolvedValue(user({ role }));

        await service.update('user-1', { role, name: 'New Name' }, 'user-1');

        expect(repository.changeRole).toHaveBeenCalledWith(
          'user-1',
          { role, name: 'New Name' },
          [],
        );
        expect(repository.update).not.toHaveBeenCalled();
      },
    );

    it('refuses the role when another request changed it first', async () => {
      repository.findById.mockResolvedValue(
        user({ role: Role.academy_moderator }),
      );
      repository.changeRole.mockResolvedValue(null);

      await expect(
        service.update('user-1', { role: Role.teacher }, 'user-1'),
      ).rejects.toThrow(errorWith(ErrorCode.ROLE_CANNOT_BE_CHANGED));
    });

    it.each([Role.student, Role.teacher, Role.admin, Role.super_admin])(
      'refuses to change the role of a %s before asking about the avatar',
      async (role) => {
        repository.findById.mockResolvedValue(user({ role }));

        await expect(
          service.update(
            'user-1',
            { role: Role.teacher, avatar_id: 'new-file' },
            'user-1',
          ),
        ).rejects.toThrow(errorWith(ErrorCode.ROLE_CANNOT_BE_CHANGED));
        expect(claims.image).not.toHaveBeenCalled();
        expect(repository.update).not.toHaveBeenCalled();
      },
    );

    it('throws 404 when the user does not exist', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.update('unknown', { name: 'New Name' }, 'user-1'),
      ).rejects.toThrow(errorWith(ErrorCode.USER_NOT_FOUND));
    });

    it('never writes hashed_password or confirmed', async () => {
      repository.findById.mockResolvedValue(user());
      repository.update.mockResolvedValue(user());

      await service.update(
        'user-1',
        { name: 'New Name', confirmed: true } as never,
        'user-1',
      );

      const [, data] = repository.update.mock.calls[0] as [
        string,
        Record<string, unknown>,
      ];
      expect(data).not.toHaveProperty('hashed_password');
      expect(data).not.toHaveProperty('confirmed');
    });

    it.each([
      [null, [linked('new-file')]],
      ['old-file', [linked('new-file'), released('old-file')]],
    ])(
      'saves a new avatar over %s with its events',
      async (avatar_id, events) => {
        repository.findById.mockResolvedValue(user({ avatar_id }));
        claims.image.mockResolvedValue(newImage);
        repository.update.mockResolvedValue(user());

        await service.update('user-1', { avatar_id: 'new-file' }, 'admin');

        expect(claims.image).toHaveBeenCalledWith(
          { userId: 'admin', purpose: 'avatar' },
          'new-file',
        );
        expect(repository.update).toHaveBeenCalledWith(
          'user-1',
          { avatar_id: 'new-file', avatar_url: 'url' },
          events,
        );
        expect(outbox.deliver).toHaveBeenCalled();
      },
    );

    it('removes the avatar and releases its file', async () => {
      repository.findById.mockResolvedValue(user({ avatar_id: 'old-file' }));
      repository.update.mockResolvedValue(user());

      await service.update('user-1', { avatar_id: null }, 'user-1');

      expect(claims.image).not.toHaveBeenCalled();
      expect(repository.update).toHaveBeenCalledWith(
        'user-1',
        { avatar_id: null, avatar_url: null },
        [released('old-file')],
      );
      expect(outbox.deliver).toHaveBeenCalled();
    });

    it.each([{ name: 'New Name' }, { avatar_id: 'old-file' }])(
      'leaves the avatar alone for %j',
      async (input) => {
        repository.findById.mockResolvedValue(user({ avatar_id: 'old-file' }));
        repository.update.mockResolvedValue(user());

        await service.update('user-1', input, 'user-1');

        expect(claims.image).not.toHaveBeenCalled();
        expect(outbox.deliver).not.toHaveBeenCalled();
      },
    );

    it('writes nothing when the image cannot be checked', async () => {
      repository.findById.mockResolvedValue(user());
      claims.image.mockRejectedValue(
        new AppException(ErrorCode.UPLOAD_SERVICE_UNAVAILABLE),
      );

      await expect(
        service.update('user-1', { avatar_id: 'new-file' }, 'user-1'),
      ).rejects.toThrow(errorWith(ErrorCode.UPLOAD_SERVICE_UNAVAILABLE));
      expect(repository.update).not.toHaveBeenCalled();
    });
  });

  describe('softDelete', () => {
    it('throws 404 when nothing transitioned', async () => {
      repository.softDelete.mockResolvedValue(0);

      await expect(service.softDelete('unknown')).rejects.toThrow(
        errorWith(ErrorCode.USER_NOT_FOUND),
      );
    });

    it('refuses the owner of an academy', async () => {
      repository.softDelete.mockResolvedValue(0);
      repository.ownsAcademy.mockResolvedValue(true);

      await expect(service.softDelete('user-1')).rejects.toThrow(
        errorWith(ErrorCode.USER_OWNS_ACADEMY),
      );
    });

    it('resolves when the row transitioned', async () => {
      repository.softDelete.mockResolvedValue(1);

      await expect(service.softDelete('user-1')).resolves.toBeUndefined();
      expect(outbox.deliver).toHaveBeenCalled();
    });
  });

  describe('findByEmailWithPassword', () => {
    it('delegates straight to the repository', async () => {
      const row = { ...user(), hashed_password: 'hashed-value' };
      repository.findByEmailWithPassword.mockResolvedValue(row);

      await expect(
        service.findByEmailWithPassword('student@beltacourses.com'),
      ).resolves.toBe(row);
      expect(repository.findByEmailWithPassword).toHaveBeenCalledWith(
        'student@beltacourses.com',
      );
    });

    it('returns null when no live user matches', async () => {
      repository.findByEmailWithPassword.mockResolvedValue(null);

      await expect(
        service.findByEmailWithPassword('unknown@example.com'),
      ).resolves.toBeNull();
    });
  });

  describe('findIdsByGroup', () => {
    it('delegates to the repository', async () => {
      repository.findIdsByGroup.mockResolvedValue(['a', 'b']);

      await expect(service.findIdsByGroup('group-1')).resolves.toEqual([
        'a',
        'b',
      ]);
      expect(repository.findIdsByGroup).toHaveBeenCalledWith('group-1');
    });
  });

  describe.each([
    ['updatePassword', { hashed_password: 'new-hash' }],
    ['resetPassword', { hashed_password: 'new-hash', confirmed: true }],
  ] as const)('%s', (method, data) => {
    it.each([
      [1, true],
      [0, false],
    ])(
      'replaces the hash it was read with: %d rows changed gives %s',
      async (changed, expected) => {
        repository.updatePassword.mockResolvedValue(changed);

        await expect(
          service[method](
            { id: 'user-1', hashed_password: 'old-hash' },
            'new-hash',
          ),
        ).resolves.toBe(expected);
        expect(repository.updatePassword).toHaveBeenCalledWith(
          'user-1',
          'old-hash',
          data,
        );
      },
    );
  });

  it.each([
    [1, true],
    [0, false],
  ])('confirmEmail: %d rows changed gives %s', async (changed, expected) => {
    repository.confirmEmail.mockResolvedValue(changed);

    await expect(service.confirmEmail('user-1', 'j@x.com')).resolves.toBe(
      expected,
    );
    expect(repository.confirmEmail).toHaveBeenCalledWith('user-1', 'j@x.com');
  });

  describe('setGroup', () => {
    it('writes the group id, or null to clear it', async () => {
      repository.update.mockResolvedValue(user());

      await service.setGroup('user-1', 'group-1');
      await service.setGroup('user-1', null);

      expect(repository.update).toHaveBeenNthCalledWith(1, 'user-1', {
        group_id: 'group-1',
      });
      expect(repository.update).toHaveBeenNthCalledWith(2, 'user-1', {
        group_id: null,
      });
    });
  });

  describe('public profiles', () => {
    it('pages them by name', async () => {
      await expect(
        service.listPublicProfiles(['a'], { search: 'j', page: 2, limit: 5 }),
      ).resolves.toEqual({
        data: [],
        meta: { total: 7, page: 2, limit: 5 },
      });
      expect(repository.findPublicProfiles).toHaveBeenCalledWith(['a'], {
        search: 'j',
        skip: 5,
        take: 5,
      });
      expect(repository.countPublicProfiles).toHaveBeenCalledWith(['a'], 'j');
    });

    it('finds all of the given ones', async () => {
      await service.findPublicProfiles(['a']);

      expect(repository.findPublicProfiles).toHaveBeenCalledWith(['a'], {});
    });
  });
});
