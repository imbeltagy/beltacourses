import { Test, TestingModule } from '@nestjs/testing';
import { Role } from '@repo/db';
import { AUTH_OPTIONS_KEY } from '../../../src/iam/constants/auth.constants';
import type {
  AuthOptions,
  RequestUser,
} from '../../../src/iam/types/auth.types';
import { UsersController } from '../../../src/iam/controllers/users.controller';
import { IamFacade } from '../../../src/iam/iam.facade';
import { CurrentUserResponseDto } from '../../../src/iam/dto/response/current-user.dto';
import { UserDetailsResponseDto } from '../../../src/iam/dto/response/user-details.dto';
import { UserResponseDto } from '../../../src/iam/dto/response/user.dto';
import { userRow } from '../../helpers/rows';

const REQUEST_USER: RequestUser = {
  id: 'user-1',
  email: 'student@beltacourses.com',
  emailConfirmed: true,
  name: 'Jane',
  role: Role.student,
  sid: 'sid-1',
  groupId: null,
  permissions: [],
};

const details = () => ({ ...userRow(), academy_memberships: [] });

describe('UsersController', () => {
  let controller: UsersController;
  let iam: {
    createUser: jest.Mock;
    getUser: jest.Mock;
    listUsers: jest.Mock;
    updateUser: jest.Mock;
    deleteUser: jest.Mock;
    assignGroup: jest.Mock;
    unassignGroup: jest.Mock;
  };

  beforeEach(async () => {
    iam = {
      createUser: jest.fn(),
      getUser: jest.fn(),
      listUsers: jest.fn(),
      updateUser: jest.fn(),
      deleteUser: jest.fn(),
      assignGroup: jest.fn(),
      unassignGroup: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: IamFacade, useValue: iam }],
    }).compile();

    controller = module.get(UsersController);
  });

  it.each([
    ['getMe', true],
    ['updateMe', [Role.student, Role.teacher]],
    ['list', undefined],
  ] as const)('%s sets ignore_email_confirmation to %s', (method, expected) => {
    const options = Reflect.getMetadata(
      AUTH_OPTIONS_KEY,
      controller[method],
    ) as AuthOptions;

    expect(options.ignore_email_confirmation).toEqual(expected);
  });

  it('create delegates to the service', async () => {
    const dto = { email: 'a@example.com', name: 'A' };
    iam.createUser.mockResolvedValue(userRow());

    await expect(
      controller.create(dto as never, undefined, 'en'),
    ).resolves.toBeInstanceOf(UserResponseDto);
    expect(iam.createUser).toHaveBeenCalledWith(dto, undefined, 'en');
  });

  it('create forwards the uploaded avatar file to the service', async () => {
    const dto = { email: 'a@example.com', name: 'A' };
    const avatar = { originalname: 'avatar.png' } as Express.Multer.File;
    iam.createUser.mockResolvedValue(userRow());

    await controller.create(dto as never, avatar, 'ar');

    expect(iam.createUser).toHaveBeenCalledWith(dto, avatar, 'ar');
  });

  it('list maps each row to UserResponseDto and keeps the meta', async () => {
    const query = { page: 1, limit: 20 };
    iam.listUsers.mockResolvedValue({
      data: [userRow()],
      meta: { total: 1, page: 1, limit: 20 },
    });

    const result = await controller.list(REQUEST_USER, query);

    expect(iam.listUsers).toHaveBeenCalledWith(query, REQUEST_USER);
    expect(result.data[0]).toBeInstanceOf(UserResponseDto);
    expect(result.data[0]).not.toHaveProperty('hashed_password');
    expect({ ...result.meta }).toEqual({ total: 1, page: 1, limit: 20 });
  });

  it('getById delegates to findById', async () => {
    iam.getUser.mockResolvedValue(details());

    const result = await controller.getById(REQUEST_USER, 'user-1');

    expect(result).toBeInstanceOf(UserDetailsResponseDto);
    expect(result).toMatchObject({ id: 'user-1' });
    expect(result).not.toHaveProperty('hashed_password');
    expect(result).not.toHaveProperty('permissions');
    expect(iam.getUser).toHaveBeenCalledWith('user-1', REQUEST_USER);
  });

  it('update delegates to the service with the path id', async () => {
    const dto = { name: 'New Name' };
    iam.updateUser.mockResolvedValue(userRow());

    await controller.update('user-1', dto as never);

    expect(iam.updateUser).toHaveBeenCalledWith('user-1', dto, undefined);
  });

  it('update forwards the uploaded avatar file to the service', async () => {
    const dto = { name: 'New Name' };
    const avatar = { originalname: 'avatar.png' } as Express.Multer.File;
    iam.updateUser.mockResolvedValue(userRow());

    await controller.update('user-1', dto as never, avatar);

    expect(iam.updateUser).toHaveBeenCalledWith('user-1', dto, avatar);
  });

  it('delete returns no body', async () => {
    iam.deleteUser.mockResolvedValue(undefined);

    await expect(controller.delete('user-1')).resolves.toBeUndefined();
    expect(iam.deleteUser).toHaveBeenCalledWith('user-1');
  });

  it('getMe resolves the profile through the token-derived user id', async () => {
    iam.getUser.mockResolvedValue(details());

    await controller.getMe(REQUEST_USER);

    expect(iam.getUser).toHaveBeenCalledWith('user-1', REQUEST_USER);
  });

  it('getMe returns the permissions the guard put on the request', async () => {
    iam.getUser.mockResolvedValue(details());

    const result = await controller.getMe({
      ...REQUEST_USER,
      role: Role.admin,
      permissions: ['academies:*'],
    });

    expect(result).toBeInstanceOf(CurrentUserResponseDto);
    expect(result.permissions).toEqual(['academies:*']);
  });

  it('updateMe updates the token-derived user, never a path id', async () => {
    const dto = { name: 'New Name' };
    iam.updateUser.mockResolvedValue(userRow());

    await controller.updateMe(REQUEST_USER, dto as never);

    expect(iam.updateUser).toHaveBeenCalledWith('user-1', dto, undefined);
  });

  it('updateMe forwards the uploaded avatar file to the service', async () => {
    const dto = { name: 'New Name' };
    const avatar = { originalname: 'avatar.png' } as Express.Multer.File;
    iam.updateUser.mockResolvedValue(userRow());

    await controller.updateMe(REQUEST_USER, dto as never, avatar);

    expect(iam.updateUser).toHaveBeenCalledWith('user-1', dto, avatar);
  });

  it('assignGroup returns the updated user', async () => {
    iam.assignGroup.mockResolvedValue(
      userRow({
        group_id: 'group-1',
        group: {
          id: 'group-1',
          name: 'Support',
          description: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
      }),
    );

    const result = await controller.assignGroup('user-1', {
      group_id: 'group-1',
    });

    expect(result).toBeInstanceOf(UserResponseDto);
    expect({ ...result.group }).toEqual({ id: 'group-1', name: 'Support' });
    expect(iam.assignGroup).toHaveBeenCalledWith('user-1', 'group-1');
  });

  it('unassignGroup delegates and returns nothing', async () => {
    iam.unassignGroup.mockResolvedValue(undefined);

    await expect(controller.unassignGroup('user-1')).resolves.toBeUndefined();
    expect(iam.unassignGroup).toHaveBeenCalledWith('user-1');
  });
});
