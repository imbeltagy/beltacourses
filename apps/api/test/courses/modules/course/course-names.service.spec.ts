import type { AcademiesFacade } from '../../../../src/academies/academies.facade';
import { CourseNamesService } from '../../../../src/courses/modules/course/course-names.service';
import type { IamFacade } from '../../../../src/iam/iam.facade';

describe('CourseNamesService', () => {
  const iam = { findUserNames: jest.fn() };
  const academies = { findNames: jest.fn() };
  const service = new CourseNamesService(
    iam as unknown as IamFacade,
    academies as unknown as AcademiesFacade,
  );

  beforeEach(() => jest.clearAllMocks());

  it('asks each module once for a whole list', async () => {
    iam.findUserNames.mockResolvedValue([{ id: 'u1', name: 'Jane' }]);
    academies.findNames.mockResolvedValue([{ id: 'a1', name: 'Belta' }]);

    const namesOf = await service.loadFor([
      { author_id: 'u1', academy_id: 'a1' },
      { author_id: 'u1', academy_id: null },
      { author_id: 'deleted', academy_id: 'deleted' },
    ]);

    expect(iam.findUserNames.mock.calls).toEqual([[['u1', 'deleted']]]);
    expect(academies.findNames.mock.calls).toEqual([[['a1', 'deleted']]]);
    expect(namesOf({ author_id: 'u1', academy_id: 'a1' })).toEqual({
      author: { id: 'u1', name: 'Jane' },
      academy: { id: 'a1', name: 'Belta' },
    });
    expect(namesOf({ author_id: null, academy_id: null })).toEqual({
      author: null,
      academy: null,
    });
  });

  it('keeps the id of a deleted user or academy, without a name', async () => {
    iam.findUserNames.mockResolvedValue([]);
    academies.findNames.mockResolvedValue([]);
    const course = { author_id: 'u1', academy_id: 'a1' };

    const namesOf = await service.loadFor([course]);

    expect(namesOf(course)).toEqual({
      author: { id: 'u1', name: null },
      academy: { id: 'a1', name: null },
    });
  });

  it('asks nothing for an empty page', async () => {
    await service.loadFor([]);

    expect(iam.findUserNames).not.toHaveBeenCalled();
    expect(academies.findNames).not.toHaveBeenCalled();
  });
});
