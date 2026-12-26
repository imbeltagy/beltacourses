import { ErrorCode } from '@repo/backend/errors';
import type { AcademiesFacade } from '../../../../src/iam/academies.facade';
import type { CatalogueRepository } from '../../../../src/courses/modules/catalogue/catalogue.repository';
import { CatalogueService } from '../../../../src/courses/modules/catalogue/catalogue.service';
import type { CourseNamesService } from '../../../../src/courses/modules/course/course-names.service';
import type { IamFacade } from '../../../../src/iam/iam.facade';
import { errorWith } from '../../../helpers/error-with';
import { academyRow, courseCardRow, courseRow } from '../../../helpers/rows';

const names = { author: { id: 'user-1', name: 'Jane' }, academy: null };
const profile = { id: 'user-1', name: 'Jane', bio: null, avatar: null };
const facts = { lecture_count: 3, has_free_demo: true };
const query = { page: 1, limit: 20 };
const meta = { total: 1, page: 1, limit: 20 };

describe('CatalogueService', () => {
  const repository = {
    findCourses: jest.fn(),
    findCourse: jest.fn(),
    countByAuthor: jest.fn(),
    countByAcademy: jest.fn(),
    findAuthorIds: jest.fn(),
  };
  const iam = { listPublicProfiles: jest.fn(), findPublicProfiles: jest.fn() };
  const academies = {
    listPublic: jest.fn(),
    findById: jest.fn(),
    findActiveMemberIds: jest.fn(),
  };
  const service = new CatalogueService(
    repository as unknown as CatalogueRepository,
    {
      loadFor: () => Promise.resolve(() => names),
    } as unknown as CourseNamesService,
    iam as unknown as IamFacade,
    academies as unknown as AcademiesFacade,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    repository.findCourses.mockResolvedValue({
      items: [courseCardRow()],
      total: 1,
    });
    repository.findCourse.mockResolvedValue({
      ...courseCardRow(),
      modules: [],
    });
    repository.countByAuthor.mockResolvedValue(new Map([['user-1', 2]]));
    repository.countByAcademy.mockResolvedValue(new Map([['academy-1', 3]]));
    repository.findAuthorIds.mockResolvedValue(['user-1', 'user-2']);
    iam.listPublicProfiles.mockResolvedValue({ data: [profile], meta });
    iam.findPublicProfiles.mockResolvedValue([profile]);
    academies.listPublic.mockResolvedValue({ data: [academyRow()], meta });
    academies.findById.mockResolvedValue(academyRow());
    academies.findActiveMemberIds.mockResolvedValue(['user-1']);
  });

  it('adds the names and lecture facts to a page of courses and to one course', async () => {
    await expect(service.listCourses(query)).resolves.toEqual({
      data: [{ ...courseRow(), ...names, ...facts }],
      meta,
    });
    await expect(service.findCourse('course-1')).resolves.toEqual({
      ...courseRow(),
      ...names,
      ...facts,
      modules: [],
    });
  });

  it('404s a course the public may not see', async () => {
    repository.findCourse.mockResolvedValue(null);

    await expect(service.findCourse('course-1')).rejects.toThrow(
      errorWith(ErrorCode.COURSE_NOT_FOUND),
    );
  });

  it('finds teachers among those with a published course', async () => {
    await expect(service.listTeachers(query)).resolves.toEqual({
      data: [{ ...profile, courses_count: 2 }],
      meta,
    });
    expect(iam.listPublicProfiles).toHaveBeenCalledWith(['user-1'], query);
    await expect(service.findTeacher('user-1')).resolves.toEqual({
      ...profile,
      courses_count: 2,
    });
  });

  it.each([
    ['has no published course', new Map(), [profile]],
    ['is deleted', new Map([['user-1', 1]]), []],
  ])('404s a teacher who %s', async (_, counts, profiles) => {
    repository.countByAuthor.mockResolvedValue(counts);
    iam.findPublicProfiles.mockResolvedValue(profiles);

    await expect(service.findTeacher('user-1')).rejects.toThrow(
      errorWith(ErrorCode.USER_NOT_FOUND),
    );
  });

  it('finds academies with their published courses', async () => {
    await expect(service.listAcademies(query)).resolves.toEqual({
      data: [{ ...academyRow(), courses_count: 3 }],
      meta,
    });
    expect(academies.listPublic).toHaveBeenCalledWith(['academy-1'], query);
  });

  it('shows on an academy only the teachers who are still members', async () => {
    await expect(service.findAcademy('academy-1')).resolves.toEqual({
      ...academyRow(),
      courses_count: 3,
      teachers: [profile],
    });
    expect(academies.findActiveMemberIds).toHaveBeenCalledWith('academy-1', [
      'user-1',
      'user-2',
    ]);
    expect(iam.findPublicProfiles).toHaveBeenCalledWith(['user-1']);
  });

  it('404s an academy without a published course', async () => {
    repository.countByAcademy.mockResolvedValue(new Map());

    await expect(service.findAcademy('academy-1')).rejects.toThrow(
      errorWith(ErrorCode.ACADEMY_NOT_FOUND),
    );
  });
});
