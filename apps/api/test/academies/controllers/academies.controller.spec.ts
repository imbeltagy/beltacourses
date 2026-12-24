import { AcademyRole, Role } from '@repo/db';
import { AcademiesController } from '../../../src/academies/controllers/academies.controller';
import type { AcademiesService } from '../../../src/academies/modules/academy/academies.service';
import { AUTH_OPTIONS_KEY } from '../../../src/iam/constants/auth.constants';
import type { RequestUser } from '../../../src/iam/types/auth.types';
import { academyRow } from '../../helpers/rows';

const user = { id: 'user-1' } as RequestUser;
const access = { academy: academyRow(), role: AcademyRole.owner };
const byAcademyId = { academies: { param: 'academyId' } };

const optionsOf = (route: object): unknown =>
  Reflect.getMetadata(AUTH_OPTIONS_KEY, route);

describe('AcademiesController', () => {
  const service = { create: jest.fn(), list: jest.fn(), update: jest.fn() };
  const controller = new AcademiesController(
    service as unknown as AcademiesService,
  );
  const { create, list, getById, update } = AcademiesController.prototype;

  it('declares who may call each route', () => {
    expect(optionsOf(create)).toEqual({
      roles: [Role.student, Role.teacher, Role.academy_moderator],
    });
    expect(optionsOf(list)).toEqual({
      roles: [Role.admin, Role.super_admin],
      permissions: 'academies:read',
    });
    expect(optionsOf(getById)).toEqual({
      permissions: 'academies:read',
      access: byAcademyId,
    });
    expect(optionsOf(update)).toEqual({
      permissions: 'academies:update',
      access: byAcademyId,
    });
  });

  it('create makes the caller the owner', async () => {
    const logo = { originalname: 'logo.png' } as Express.Multer.File;
    service.create.mockResolvedValue(academyRow());

    await expect(
      controller.create(user, { name: 'A' }, logo),
    ).resolves.toMatchObject({ id: 'academy-1' });
    expect(service.create).toHaveBeenCalledWith('user-1', { name: 'A' }, logo);
  });

  it('getById answers from the resource the guard loaded', () => {
    expect(controller.getById(access)).toMatchObject({
      id: 'academy-1',
      role: AcademyRole.owner,
    });
  });

  it('update passes the loaded academy', async () => {
    service.update.mockResolvedValue(academyRow({ name: 'B' }));

    await expect(
      controller.update(access, { name: 'B' }),
    ).resolves.toMatchObject({ name: 'B' });
    expect(service.update).toHaveBeenCalledWith(
      access.academy,
      { name: 'B' },
      undefined,
    );
  });
});
