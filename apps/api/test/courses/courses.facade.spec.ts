import { ErrorCode } from '@repo/backend/errors';
import { AcademyRole } from '../../src/iam/prisma/generated/enums';
import { PurchaseStatus } from '../../src/purchases/prisma/generated/enums';
import type { AcademiesFacade } from '../../src/iam/academies.facade';
import { CoursesFacade } from '../../src/courses/courses.facade';
import type { CoursesRepository } from '../../src/courses/modules/course/courses.repository';
import type { CourseNamesService } from '../../src/courses/modules/course/course-names.service';
import type { OwnedCoursesService } from '../../src/courses/modules/owned/owned-courses.service';
import type { ProgressService } from '../../src/courses/modules/progress/progress.service';
import type { SavedCoursesService } from '../../src/courses/modules/saved/saved-courses.service';
import type { PurchasesFacade } from '../../src/purchases/purchases.facade';
import { errorWith } from '../helpers/error-with';
import { courseRow } from '../helpers/rows';

describe('CoursesFacade', () => {
  const courses = {
    findSummary: jest.fn(),
    findThumbnails: jest.fn(),
    isPublished: jest.fn(),
  };
  const owned = { isOwned: jest.fn() };
  const saved = { isSaved: jest.fn() };
  const progress = { findOne: jest.fn() };
  const academies = { findRoles: jest.fn() };
  const loadFor = jest.fn();
  const purchases = { findLastPaid: jest.fn() };
  const facade = new CoursesFacade(
    courses as unknown as CoursesRepository,
    owned as unknown as OwnedCoursesService,
    saved as unknown as SavedCoursesService,
    progress as unknown as ProgressService,
    academies as unknown as AcademiesFacade,
    { loadFor } as unknown as CourseNamesService,
    purchases as unknown as PurchasesFacade,
  );
  const ofAcademy = courseRow({ academy_id: 'academy-1', author_id: null });

  beforeEach(() => {
    jest.resetAllMocks();
    courses.findSummary.mockResolvedValue(ofAcademy);
    owned.isOwned.mockResolvedValue(false);
    saved.isSaved.mockResolvedValue(true);
    academies.findRoles.mockResolvedValue([]);
    purchases.findLastPaid.mockResolvedValue(null);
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
      purchase: null,
    });
    await expect(
      facade.findSaleFacts('course-1', 'user-2'),
    ).resolves.toMatchObject({ can_watch, title: ofAcademy.title });
  });

  it('tells a viewer about their last purchase', async () => {
    const purchase = {
      id: 'purchase-1',
      status: PurchaseStatus.refunded,
      completed_at: new Date(),
    };
    purchases.findLastPaid.mockResolvedValue(purchase);

    await expect(
      facade.findViewer('course-1', 'user-2'),
    ).resolves.toMatchObject({ owned: false, purchase });
    expect(purchases.findLastPaid).toHaveBeenCalledWith('user-2', 'course-1');
  });

  it('shows sold courses with one question for all', async () => {
    const names = { author: { id: 'user-1', name: 'Omar' }, academy: null };
    const refs = { author_id: 'user-1', academy_id: null };
    const kept = { course_id: 'course-1', ...refs };
    const gone = { course_id: 'course-2', ...refs };
    loadFor.mockResolvedValue(() => names);
    courses.findThumbnails.mockResolvedValue([
      { id: 'course-1', thumbnail_id: 'file-1', thumbnail_url: 'url' },
    ]);

    const soldAs = await facade.loadSold([kept, kept, gone]);

    expect(courses.findThumbnails).toHaveBeenCalledTimes(1);
    expect(courses.findThumbnails).toHaveBeenCalledWith([
      'course-1',
      'course-2',
    ]);
    expect(soldAs(kept)).toEqual({
      ...names,
      thumbnail: { id: 'file-1', url: 'url' },
    });
    expect(soldAs(gone)).toEqual({ ...names, thumbnail: null });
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
