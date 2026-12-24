import { AcademiesFacade } from '../../src/academies/academies.facade';
import type { AcademiesService } from '../../src/academies/modules/academy/academies.service';
import type { AcademyMembersService } from '../../src/academies/modules/members/academy-members.service';

describe('AcademiesFacade', () => {
  it('finds the names of academies', async () => {
    const names = [{ id: 'academy-1', name: 'Belta Academy' }];
    const service = { findNames: jest.fn().mockResolvedValue(names) };
    const facade = new AcademiesFacade(
      service as unknown as AcademiesService,
      {} as AcademyMembersService,
    );

    await expect(facade.findNames(['academy-1'])).resolves.toBe(names);
    expect(service.findNames).toHaveBeenCalledWith(['academy-1']);
  });

  it('asks the members for roles, shares and who is still a member', async () => {
    const members = {
      findRoles: jest.fn().mockResolvedValue([]),
      findProfitShare: jest.fn().mockResolvedValue(40),
      findActiveUserIds: jest.fn().mockResolvedValue(['user-1']),
    };
    const facade = new AcademiesFacade(
      {} as AcademiesService,
      members as unknown as AcademyMembersService,
    );

    await expect(facade.findRoles('user-1', ['academy-1'])).resolves.toEqual(
      [],
    );
    await expect(facade.findProfitShare('academy-1', 'user-1')).resolves.toBe(
      40,
    );
    await expect(
      facade.findActiveMemberIds('academy-1', ['user-1']),
    ).resolves.toEqual(['user-1']);
  });
});
