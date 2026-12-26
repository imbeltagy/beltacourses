import { AcademyRole } from '../../../src/iam/prisma/generated/client';
import { AcademyMembersController } from '../../../src/iam/controllers/academy-members.controller';
import type { AcademyMembersService } from '../../../src/iam/modules/members/academy-members.service';
import { AUTH_OPTIONS_KEY } from '../../../src/iam/constants/auth.constants';
import type { RequestUser } from '../../../src/iam/types/auth.types';
import { academyMemberRow, academyRow } from '../../helpers/rows';

const user = { id: 'user-1' } as RequestUser;
const access = { academy: academyRow(), role: AcademyRole.owner };
const byAcademyId = { academies: { param: 'academyId' } };

const optionsOf = (route: object): unknown =>
  Reflect.getMetadata(AUTH_OPTIONS_KEY, route);

describe('AcademyMembersController', () => {
  const service = {
    list: jest.fn(),
    leave: jest.fn(),
    remove: jest.fn(),
    setProfitShare: jest.fn(),
  };
  const controller = new AcademyMembersController(
    service as unknown as AcademyMembersService,
  );
  const { list, leave, remove, setProfitShare } =
    AcademyMembersController.prototype;

  it.each([
    ['list', list, 'academies:read_members'],
    ['leave', leave, 'academies:leave'],
    ['remove', remove, 'academies:remove_member'],
    ['setProfitShare', setProfitShare, 'academies:set_profit_share'],
  ])('%s needs its permission on the academy', (_, route, permissions) => {
    expect(optionsOf(route)).toEqual({ permissions, access: byAcademyId });
  });

  it('list maps for the role of the caller', async () => {
    service.list.mockResolvedValue({
      data: [academyMemberRow()],
      meta: { total: 1, page: 1, limit: 20 },
    });
    const query = { page: 1, limit: 20 };

    const asOwner = await controller.list(access, user, query);
    const asTeacher = await controller.list(
      { ...access, role: AcademyRole.teacher },
      user,
      query,
    );

    expect(asOwner.data[0]).toHaveProperty('status', 'active');
    expect(asTeacher.data[0]?.status).toBeUndefined();
  });

  it('leave ends the membership of the caller', async () => {
    await controller.leave(access, user, 'ar');

    expect(service.leave).toHaveBeenCalledWith(access, 'user-1', 'ar');
  });

  it('remove ends the membership of the path user', async () => {
    await controller.remove(access, 'user-2', 'en');

    expect(service.remove).toHaveBeenCalledWith(access, 'user-2', 'en');
  });
});
