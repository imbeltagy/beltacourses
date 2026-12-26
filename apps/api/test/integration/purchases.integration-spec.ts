import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ErrorCode } from '@repo/backend/errors';
import { CoursesPrismaService } from '../../src/courses/prisma/courses-prisma.service';
import { PurchasesPrismaService } from '../../src/purchases/prisma/purchases-prisma.service';
import { AppModule } from '../../src/app.module';
import { CoursesFacade } from '../../src/courses/courses.facade';
import { CourseModulesRepository } from '../../src/courses/modules/course-modules/course-modules.repository';
import { CoursesRepository } from '../../src/courses/modules/course/courses.repository';
import { CoursesService } from '../../src/courses/modules/course/courses.service';
import { LecturesRepository } from '../../src/courses/modules/lectures/lectures.repository';
import { OwnedCoursesRepository } from '../../src/courses/modules/owned/owned-courses.repository';
import { OwnedCoursesService } from '../../src/courses/modules/owned/owned-courses.service';
import { ProgressService } from '../../src/courses/modules/progress/progress.service';
import { PublishingService } from '../../src/courses/modules/publishing/publishing.service';
import { PublishingRepository } from '../../src/courses/modules/publishing/publishing.repository';
import { SavedCoursesService } from '../../src/courses/modules/saved/saved-courses.service';
import { PurchasesService } from '../../src/purchases/modules/purchase/purchases.service';
import { RefundsService } from '../../src/purchases/modules/refunds/refunds.service';
import { UploadsAdapter } from '../../src/storage/uploads.adapter';
import { errorWith } from '../helpers/error-with';
import { FakeUploads } from './fake-uploads';

const AUTHOR = randomUUID();
const ADMIN = randomUUID();
const PAGE = { page: 1, limit: 20 };

describe('Purchases, lists and progress (integration)', () => {
  let app: INestApplication;
  let prisma: PurchasesPrismaService['client'];
  let courseDb: CoursesPrismaService['client'];
  let courses: CoursesRepository;
  let modules: CourseModulesRepository;
  let lectures: LecturesRepository;
  let publishingRepository: PublishingRepository;
  let publishing: PublishingService;
  let management: CoursesService;
  let purchases: PurchasesService;
  let refunds: RefundsService;
  let facade: CoursesFacade;
  let owned: OwnedCoursesService;
  let ownedRows: OwnedCoursesRepository;
  let saved: SavedCoursesService;
  let progress: ProgressService;

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(UploadsAdapter)
      .useValue(new FakeUploads())
      .compile();
    app = fixture.createNestApplication();
    await app.init();

    const get = <T>(type: new (...args: never[]) => T) =>
      fixture.get(type, { strict: false });
    prisma = fixture.get(PurchasesPrismaService).client;
    courseDb = fixture.get(CoursesPrismaService).client;
    courses = get(CoursesRepository);
    modules = get(CourseModulesRepository);
    lectures = get(LecturesRepository);
    publishingRepository = get(PublishingRepository);
    publishing = get(PublishingService);
    management = get(CoursesService);
    purchases = get(PurchasesService);
    refunds = get(RefundsService);
    facade = get(CoursesFacade);
    owned = get(OwnedCoursesService);
    ownedRows = get(OwnedCoursesRepository);
    saved = get(SavedCoursesService);
    progress = get(ProgressService);
  });

  afterAll(async () => {
    const where = { author_id: AUTHOR };
    await prisma.purchase.deleteMany({ where });
    await courseDb.course.deleteMany({ where });
    await app.close();
  });

  const publishedCourse = async (price_cents = 1000) => {
    const file = randomUUID();
    const course = await courses.create({
      title: 'Bought',
      description: 'About',
      thumbnail: { id: file, url: `https://files.test/${file}.png` },
      author_id: AUTHOR,
      academy_id: null,
    });
    await courses.setPrice(course.id, price_cents);
    const module = await modules.create(course.id, { title: 'M' });
    const ids: string[] = [];
    for (const title of ['1', '2', '3']) {
      const lecture = await lectures.create(course.id, module.id, {
        title,
        content: 'text',
      });
      ids.push(lecture.id);
    }
    await publishingRepository.publish(course.id, false);
    return { id: course.id, module: module.id, lectures: ids };
  };

  const buyNow = async (student: string, courseId: string) => {
    const purchase = await purchases.buy(student, courseId);
    return purchases.complete(student, purchase.id);
  };

  const outcomes = async (actions: Promise<unknown>[]) =>
    (await Promise.allSettled(actions)).map(({ status }) => status);

  const rowsOf = (student_id: string) =>
    prisma.purchase.findMany({ where: { student_id } });

  it('makes one purchase of many clicks, and one of many completions', async () => {
    const student = randomUUID();
    const course = await publishedCourse();

    const bought = await Promise.all(
      Array.from({ length: 6 }, () => purchases.buy(student, course.id)),
    );
    expect(new Set(bought.map(({ id }) => id)).size).toBe(1);

    const results = await outcomes(
      Array.from({ length: 4 }, () =>
        purchases.complete(student, bought[0]!.id),
      ),
    );
    expect(results).toEqual(Array(4).fill('fulfilled'));
    await expect(rowsOf(student)).resolves.toHaveLength(1);
    await expect(owned.isOwned(student, course.id)).resolves.toBe(true);
    await expect(purchases.buy(student, course.id)).rejects.toThrow(
      errorWith(ErrorCode.COURSE_ALREADY_OWNED),
    );
  });

  it('completes a free course in one step, also from two tabs', async () => {
    const student = randomUUID();
    const course = await publishedCourse(0);

    const results = await Promise.allSettled([
      purchases.buy(student, course.id),
      purchases.buy(student, course.id),
    ]);

    expect(results.some(({ status }) => status === 'fulfilled')).toBe(true);
    for (const result of results) {
      if (result.status === 'rejected') {
        expect(result.reason).toEqual(
          errorWith(ErrorCode.COURSE_ALREADY_OWNED),
        );
      }
    }
    await expect(rowsOf(student)).resolves.toMatchObject([
      { status: 'completed' },
    ]);
  });

  it('keeps the reserved price of a course closed or repriced meanwhile', async () => {
    const student = randomUUID();
    const course = await publishedCourse(1000);
    const pending = await purchases.buy(student, course.id);

    await courses.setPrice(course.id, 5000);
    await publishing.close(course.id);

    await expect(purchases.buy(student, course.id)).resolves.toMatchObject({
      id: pending.id,
      price_cents: 1000,
    });
    await expect(
      purchases.complete(student, pending.id),
    ).resolves.toMatchObject({ status: 'completed', price_cents: 1000 });
    await expect(purchases.buy(randomUUID(), course.id)).rejects.toThrow(
      errorWith(ErrorCode.COURSE_NOT_FOR_SALE),
    );
  });

  it('prices an expired purchase again, and still completes the old one', async () => {
    const student = randomUUID();
    const course = await publishedCourse(1000);
    const old = await purchases.buy(student, course.id);
    await prisma.purchase.update({
      where: { id: old.id },
      data: { expires_at: new Date(Date.now() - 1000) },
    });
    await expect(
      purchases.findOfStudent(student, old.id),
    ).resolves.toMatchObject({ status: 'expired' });
    await courses.setPrice(course.id, 2000);

    const fresh = await purchases.buy(student, course.id);
    expect(fresh).toMatchObject({ price_cents: 2000, status: 'pending' });

    await purchases.complete(student, old.id);
    await expect(
      purchases.findOfStudent(student, fresh.id),
    ).resolves.toMatchObject({ status: 'expired' });
    await expect(purchases.complete(student, fresh.id)).rejects.toThrow(
      errorWith(ErrorCode.COURSE_ALREADY_OWNED),
    );
  });

  it.each([
    ['back to draft', (id: string) => publishing.unpublish(id)],
    ['delete', (id: string) => management.softDelete(id)],
  ])(
    'never leaves a purchase behind a %s made at the same time',
    async (_, act) => {
      for (let round = 0; round < 8; round += 1) {
        const student = randomUUID();
        const course = await publishedCourse();

        const [bought, done] = await outcomes([
          purchases.buy(student, course.id),
          act(course.id),
        ]);

        expect(bought === 'fulfilled' && done === 'fulfilled').toBe(false);
        if (done === 'fulfilled') {
          await expect(rowsOf(student)).resolves.toEqual([]);
        }
      }
    },
  );

  it('refuses back to draft and delete once a course was bought, also refunded', async () => {
    const student = randomUUID();
    const course = await publishedCourse();
    const purchase = await buyNow(student, course.id);
    const refused = errorWith(ErrorCode.COURSE_HAS_PURCHASES);

    const request = await refunds.create(student, purchase.id, 'why');
    await refunds.approve(request.id, ADMIN);

    await expect(publishing.unpublish(course.id)).rejects.toThrow(refused);
    await expect(management.softDelete(course.id)).rejects.toThrow(refused);
  });

  it('lets one of two admins decide, ends access and keeps the progress', async () => {
    const student = randomUUID();
    const course = await publishedCourse();
    const purchase = await buyNow(student, course.id);
    await progress.complete(student, course.id, course.lectures[0]!);

    const asked = await outcomes([
      refunds.create(student, purchase.id, 'one'),
      refunds.create(student, purchase.id, 'two'),
    ]);
    expect(asked.sort()).toEqual(['fulfilled', 'rejected']);
    const { id } = await prisma.refundRequest.findFirstOrThrow({
      where: { purchase_id: purchase.id },
    });

    const results = await Promise.allSettled([
      refunds.approve(id, ADMIN),
      refunds.approve(id, randomUUID()),
    ]);
    expect(results.map(({ status }) => status).sort()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    expect(results.find(({ status }) => status === 'rejected')).toMatchObject({
      reason: errorWith(ErrorCode.REFUND_ALREADY_DECIDED),
    });
    await expect(owned.isOwned(student, course.id)).resolves.toBe(false);

    // A `purchase.completed` delivered again, after the refund.
    await ownedRows.grant({
      purchase_id: purchase.id,
      user_id: student,
      course_id: course.id,
    });
    await expect(owned.isOwned(student, course.id)).resolves.toBe(false);

    await buyNow(student, course.id);
    await expect(
      progress.findForOwner(student, course.id),
    ).resolves.toMatchObject({ percent: 33 });
  });

  it('finds purchases for staff by number, title and day', async () => {
    const student = randomUUID();
    const course = await publishedCourse();
    const { id, number } = await buyNow(student, course.id);
    await prisma.purchase.update({
      where: { id },
      data: { created_at: new Date('2020-05-10T23:59:59.000Z') },
    });
    const find = async (query: object) =>
      (await purchases.list({ ...PAGE, ...query })).data.map((row) => row.id);

    await expect(find({ search: String(number) })).resolves.toContain(id);
    await expect(find({ search: `bc-${number}` })).resolves.toEqual([id]);
    await expect(find({ search: 'BC-999999999' })).resolves.toEqual([]);
    const day = { created_from: '2020-05-10', created_to: '2020-05-10' };
    await expect(find(day)).resolves.toEqual([id]);
    await expect(find({ created_to: '2020-05-09' })).resolves.toEqual([]);

    const request = await refunds.create(student, id, 'why');
    await expect(refunds.findDetails(request.id)).resolves.toMatchObject({
      purchase: {
        thumbnail: { url: expect.stringContaining('files.test') as string },
        author: { id: AUTHOR },
        refund_requests: [{ status: 'pending' }],
        student: { id: student },
      },
    });
  });

  it('follows a purchase through a refund and a second one', async () => {
    const student = randomUUID();
    const course = await publishedCourse();
    const viewed = async () =>
      (await facade.findViewer(course.id, student)).purchase;

    const pending = await purchases.buy(student, course.id);
    await expect(viewed()).resolves.toBeNull();
    await purchases.complete(student, pending.id);
    await expect(viewed()).resolves.toMatchObject({
      id: pending.id,
      status: 'completed',
    });

    const request = await refunds.create(student, pending.id, 'why');
    const listed = await purchases.listOfStudent(student, PAGE);
    expect(listed.data[0]).toMatchObject({
      thumbnail: { url: expect.stringContaining('files.test') as string },
      author: { id: AUTHOR },
      academy: null,
      refund_requests: [{ id: request.id, status: 'pending' }],
    });
    await refunds.approve(request.id, ADMIN);
    await expect(viewed()).resolves.toMatchObject({ status: 'refunded' });

    const again = await buyNow(student, course.id);
    await expect(viewed()).resolves.toMatchObject({
      id: again.id,
      status: 'completed',
    });
  });

  it('keeps a refund that arrives before its purchase', async () => {
    const course = await publishedCourse();
    const event = {
      purchase_id: randomUUID(),
      user_id: randomUUID(),
      course_id: course.id,
    };

    await ownedRows.revoke(event);
    await ownedRows.grant(event);

    await expect(owned.isOwned(event.user_id, course.id)).resolves.toBe(false);
  });

  it('follows the progress through reorder, delete, undo and new lectures', async () => {
    const student = randomUUID();
    const course = await publishedCourse(0);
    await purchases.buy(student, course.id);
    const [one, two, three] = course.lectures as [string, string, string];

    await Promise.all([
      progress.complete(student, course.id, one),
      progress.complete(student, course.id, one),
    ]);
    await expect(progress.findOne(student, course.id)).resolves.toMatchObject({
      percent: 33,
      unlocked_lecture_ids: [one, two],
    });

    await modules.reorder(course.id, [
      { id: course.module, lecture_ids: [three, one, two] },
    ]);
    await expect(progress.findOne(student, course.id)).resolves.toMatchObject({
      unlocked_lecture_ids: [three, one, two],
    });

    await progress.undo(student, course.id, one);
    await lectures.delete(course.id, two);
    await lectures.create(course.id, course.module, {
      title: '4',
      content: 'text',
    });
    await expect(progress.findOne(student, course.id)).resolves.toMatchObject({
      percent: 0,
      unlocked_lecture_ids: [three, one, expect.any(String)],
      next_lecture: { id: three },
    });

    const list = await owned.list(student, PAGE);
    expect(list.data).toMatchObject([{ id: course.id, progress_percent: 0 }]);
  });

  it('shows a saved course only while it is published', async () => {
    const student = randomUUID();
    const course = await publishedCourse();

    await Promise.all([
      saved.add(student, course.id),
      saved.add(student, course.id),
    ]);
    await expect(saved.list(student, PAGE)).resolves.toMatchObject({
      meta: { total: 1 },
    });
    await expect(saved.findIds(student)).resolves.toEqual([course.id]);

    await publishing.close(course.id);
    await expect(saved.findIds(student)).resolves.toEqual([]);
    await expect(saved.list(student, PAGE)).resolves.toMatchObject({
      meta: { total: 0 },
    });
    await saved.remove(student, course.id);
    await saved.remove(student, course.id);
  });

  it('lets a completed demo open nothing, and keeps what was open', async () => {
    const student = randomUUID();
    const course = await publishedCourse(0);
    await purchases.buy(student, course.id);
    const [one, two, three] = course.lectures as [string, string, string];
    const demo = (id: string, is_demo: boolean) =>
      lectures.update(course.id, id, { is_demo });
    const unlocked = async () =>
      (await progress.findOne(student, course.id)).unlocked_lecture_ids;

    await demo(two, true);
    await progress.complete(student, course.id, two);
    await expect(unlocked()).resolves.toEqual([one, two]);

    await demo(two, false);
    await progress.complete(student, course.id, one);
    await expect(unlocked()).resolves.toEqual([one, two, three]);

    // Undone, moved behind a new lecture, and still open.
    await progress.undo(student, course.id, one);
    const added = await lectures.create(course.id, course.module, {
      title: 'New',
      content: 'text',
    });
    await modules.reorder(course.id, [
      {
        id: course.module,
        lecture_ids: [added.id, one, two, three],
      },
    ]);
    await expect(unlocked()).resolves.toEqual([added.id, one, two, three]);
  });

  it('opens a lecture added after the last completed one, and keeps it', async () => {
    const student = randomUUID();
    const course = await publishedCourse(0);
    await purchases.buy(student, course.id);
    for (const id of course.lectures) {
      await progress.complete(student, course.id, id);
    }
    const add = async (title: string) =>
      (
        await lectures.create(course.id, course.module, {
          title,
          content: 'text',
        })
      ).id;

    const fourth = await add('4');
    await expect(progress.findOne(student, course.id)).resolves.toMatchObject({
      next_lecture: { id: fourth },
    });

    const between = await add('between');
    await modules.reorder(course.id, [
      {
        id: course.module,
        lecture_ids: [...course.lectures, between, fourth],
      },
    ]);
    const after = await progress.findOne(student, course.id);
    expect(after.unlocked_lecture_ids).toEqual([
      ...course.lectures,
      between,
      fourth,
    ]);
  });

  it('answers 30 buyers during returns to draft without failing', async () => {
    const course = await publishedCourse();
    const students = Array.from({ length: 30 }, () => randomUUID());

    const [bought, drafts] = await Promise.all([
      Promise.allSettled(
        students.map((student) => purchases.buy(student, course.id)),
      ),
      Promise.allSettled(
        Array.from({ length: 3 }, () => publishing.unpublish(course.id)),
      ),
    ]);

    const expected = [
      ErrorCode.COURSE_NOT_FOR_SALE,
      ErrorCode.COURSE_STATUS_CONFLICT,
      ErrorCode.COURSE_HAS_PURCHASES,
    ];
    for (const result of [...bought, ...drafts]) {
      if (result.status === 'rejected') {
        expect(expected).toContain((result.reason as { error: string }).error);
      }
    }
    const sold = bought.some(({ status }) => status === 'fulfilled');
    const drafted = drafts.some(({ status }) => status === 'fulfilled');
    expect(sold && drafted).toBe(false);
  }, 30_000);

  it('changes nothing on a replayed confirmation', async () => {
    const student = randomUUID();
    const course = await publishedCourse();
    const purchase = await buyNow(student, course.id);

    await expect(purchases.confirmPayment(purchase.id)).resolves.toMatchObject({
      status: 'completed',
    });
    const request = await refunds.create(student, purchase.id, 'why');
    await refunds.approve(request.id, ADMIN);

    await expect(purchases.confirmPayment(purchase.id)).resolves.toMatchObject({
      status: 'refunded',
    });
    await expect(owned.isOwned(student, course.id)).resolves.toBe(false);
  });
});
