import { ErrorCode } from '@repo/backend/errors';
import { AcademyRole } from '@repo/db';
import type { AcademiesFacade } from '../../src/academies/academies.facade';
import { CoursesFacade } from '../../src/courses/courses.facade';
import type { CoursesRepository } from '../../src/courses/modules/course/courses.repository';
import type { OwnedCoursesService } from '../../src/courses/modules/owned/owned-courses.service';
import type { ProgressService } from '../../src/courses/modules/progress/progress.service';
import type { SavedCoursesService } from '../../src/courses/modules/saved/saved-courses.service';
import { errorWith } from '../helpers/error-with';
import { courseRow } from '../helpers/rows';

describe('CoursesFacade', () => {
  const courses = { findSummary: jest.fn(), isPublished: jest.fn() };
  const owned = { isOwned: jest.fn() };
  const saved = { isSaved: jest.fn() };
  const progress = { findOne: jest.fn() };
  const academies = { findRoles: jest.fn() };
  const facade = new CoursesFacade(
    courses as unknown as CoursesRepository,
    owned as unknown as OwnedCoursesService,
    saved as unknown as SavedCoursesService,
    progress as unknown as ProgressService,
    academies as unknown as AcademiesFacade,
  );
  const ofAcademy = courseRow({ academy_id: 'academy-1', author_id: null });

  beforeEach(() => {
    jest.resetAllMocks();
    courses.findSummary.mockResolvedValue(ofAcademy);
    owned.isOwned.mockResolvedValue(false);
    saved.isSaved.mockResolvedValue(true);
    academies.findRoles.mockResolvedValue([]);
  });

  it.each([
    ['a stranger', [], false, false],
    ['a buyer', [], true, true],
    ['the owner', [{ role: AcademyRole.owner }], false, true],
    ['a teacher of the academy', [{ role: AcademyRole.teacher }], false, false],
  ])('tells whether %s can watch', async (_, roles, bought, can_watch) => {
    academies.findRoles.mockResolvedValue(roles);
    owned.isOwned.mockResolvedValue(bought);

    await expect(facade.findViewer('course-1', 'user-2')).resolves.toEqual({
      owned: bought,
      saved: true,
      can_watch,
    });
    await expect(
      facade.findSaleFacts('course-1', 'user-2'),
    ).resolves.toMatchObject({ can_watch, title: ofAcademy.title });
  });

  it('counts the writer of their own course as able to watch', async () => {
    courses.findSummary.mockResolvedValue(courseRow());

    await expect(
      facade.findSaleFacts('course-1', 'user-1'),
    ).resolves.toMatchObject({ can_watch: true });
  });

  it('refuses a deleted course', async () => {
    courses.findSummary.mockResolvedValue(null);

    await expect(facade.findViewer('course-1', 'user-1')).rejects.toThrow(
      errorWith(ErrorCode.COURSE_NOT_FOUND),
    );
  });

  it('passes on the other questions', async () => {
    courses.isPublished.mockResolvedValue(true);
    progress.findOne.mockResolvedValue({ percent: 40 });

    await expect(facade.isPublished('course-1')).resolves.toBe(true);
    await expect(
      facade.findProgressPercent('user-1', 'course-1'),
    ).resolves.toBe(40);
  });
});
