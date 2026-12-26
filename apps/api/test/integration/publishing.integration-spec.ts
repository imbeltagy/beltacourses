import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ErrorCode } from '@repo/backend/errors';
import { CoursesPrismaService } from '../../src/courses/prisma/courses-prisma.service';
import { IamPrismaService } from '../../src/iam/prisma/iam-prisma.service';
import { AppModule } from '../../src/app.module';
import { OutboxService } from '../../src/events/outbox.service';
import { UserService } from '../../src/iam/modules/user/user.service';
import { CatalogueRepository } from '../../src/courses/modules/catalogue/catalogue.repository';
import { CourseModulesRepository } from '../../src/courses/modules/course-modules/course-modules.repository';
import { CoursesRepository } from '../../src/courses/modules/course/courses.repository';
import { LecturesRepository } from '../../src/courses/modules/lectures/lectures.repository';
import { PublishingRepository } from '../../src/courses/modules/publishing/publishing.repository';
import { PlatformFeesService } from '../../src/purchases/modules/platform-fees/platform-fees.service';
import { UploadsAdapter } from '../../src/storage/uploads.adapter';
import { errorWith } from '../helpers/error-with';
import { FakeUploads } from './fake-uploads';

const AUTHOR = randomUUID();

const noSales = () => Promise.resolve(false);

describe('Publishing and fees (integration)', () => {
  let app: INestApplication;
  let prisma: CoursesPrismaService['client'];
  let iam: IamPrismaService['client'];
  let courses: CoursesRepository;
  let modules: CourseModulesRepository;
  let lectures: LecturesRepository;
  let publishing: PublishingRepository;
  let catalogue: CatalogueRepository;
  let fees: PlatformFeesService;

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(UploadsAdapter)
      .useValue(new FakeUploads())
      .compile();
    app = fixture.createNestApplication();
    await app.init();

    const get = <T>(type: new (...args: never[]) => T) =>
      fixture.get(type, { strict: false });
    prisma = fixture.get(CoursesPrismaService).client;
    iam = fixture.get(IamPrismaService).client;
    courses = get(CoursesRepository);
    modules = get(CourseModulesRepository);
    lectures = get(LecturesRepository);
    publishing = get(PublishingRepository);
    catalogue = get(CatalogueRepository);
    fees = get(PlatformFeesService);
  });

  afterAll(async () => {
    await prisma.course.deleteMany({ where: { author_id: AUTHOR } });
    await app.close();
  });

  const newCourse = async (title = 'Course') => {
    const id = randomUUID();
    const course = await courses.create({
      title,
      description: 'About',
      thumbnail: { id, url: `https://files.test/${id}.png` },
      author_id: AUTHOR,
      academy_id: null,
    });
    await courses.setPrice(course.id, 0);
    const module = await modules.create(course.id, { title: 'M' });
    return { course, module };
  };

  const readyCourse = async (title?: string) => {
    const { course, module } = await newCourse(title);
    const lecture = await lectures.create(course.id, module.id, {
      title: 'L',
      content: 'text',
    });
    return { course, module, lecture };
  };

  const statusOf = async (id: string) =>
    (await prisma.course.findUniqueOrThrow({ where: { id } })).status;

  const assertNeverIncomplete = async (id: string) => {
    if ((await statusOf(id)) !== 'published') return;
    await expect(
      prisma.lecture.count({ where: { course_id: id } }),
    ).resolves.toBeGreaterThan(0);
    await expect(
      prisma.lecture.count({ where: { course_id: id, content: '' } }),
    ).resolves.toBe(0);
  };

  it('refuses a draft that is not ready, and keeps it a draft', async () => {
    const { course } = await newCourse();

    await expect(publishing.publish(course.id, false)).rejects.toThrow(
      errorWith(ErrorCode.COURSE_NOT_PUBLISHABLE),
    );
    await expect(statusOf(course.id)).resolves.toBe('draft');
  });

  it('keeps a published course publishable against every edit', async () => {
    const { course, module, lecture } = await readyCourse();
    await publishing.publish(course.id, false);
    const refused = errorWith(ErrorCode.PUBLISHED_COURSE_INCOMPLETE);

    await expect(lectures.delete(course.id, lecture.id)).rejects.toThrow(
      refused,
    );
    await expect(modules.delete(course.id, module.id)).rejects.toThrow(refused);
    await expect(
      lectures.update(course.id, lecture.id, { content: '' }),
    ).rejects.toThrow(refused);
    await expect(
      lectures.create(course.id, module.id, { title: 'Empty' }),
    ).rejects.toThrow(refused);
    await expect(
      prisma.lecture.findMany({ where: { course_id: course.id } }),
    ).resolves.toEqual([expect.objectContaining({ content: 'text' })]);
  });

  it.each([
    [
      'deleting the last lecture',
      (c: string, l: string) => lectures.delete(c, l),
    ],
    [
      'emptying a lecture',
      (c: string, l: string) => lectures.update(c, l, { content: '' }),
    ],
  ])('never ends incomplete when publishing races %s', async (_, edit) => {
    for (let i = 0; i < 10; i++) {
      const { course, lecture } = await readyCourse();

      const [published, edited] = await Promise.allSettled([
        publishing.publish(course.id, false),
        edit(course.id, lecture.id),
      ]);

      // Whichever came second is refused.
      expect([published.status, edited.status].sort()).toEqual([
        'fulfilled',
        'rejected',
      ]);
      await assertNeverIncomplete(course.id);
    }
  });

  it('moves only forward from draft, and back while published', async () => {
    const { course } = await readyCourse();
    const conflict = errorWith(ErrorCode.COURSE_STATUS_CONFLICT);

    await expect(publishing.close(course.id)).rejects.toThrow(conflict);
    await expect(publishing.unpublish(course.id, noSales)).rejects.toThrow(
      conflict,
    );
    await publishing.publish(course.id, false);
    await expect(publishing.publish(course.id, false)).rejects.toThrow(
      conflict,
    );
    await publishing.unpublish(course.id, noSales);
    await publishing.publish(course.id, false);
    await publishing.close(course.id);

    await expect(statusOf(course.id)).resolves.toBe('closed');
    await expect(publishing.publish(course.id, false)).rejects.toThrow(
      conflict,
    );
    await expect(publishing.unpublish(course.id, noSales)).rejects.toThrow(
      conflict,
    );
    await expect(catalogue.findCourse(course.id)).resolves.toBeNull();
  });

  it('reads % and _ of a search as themselves', async () => {
    const { course } = await readyCourse('100%_sure');
    const other = await readyCourse('100 percent sure');
    await publishing.publish(course.id, false);
    await publishing.publish(other.course.id, false);

    const { items } = await catalogue.findCourses({
      page: 1,
      limit: 100,
      author_id: AUTHOR,
      search: '0%_s',
    });

    expect(items.map(({ id }) => id)).toEqual([course.id]);
  });

  it('keeps the fees it is given, and only those', async () => {
    const before = await fees.find();
    try {
      await expect(fees.update({ teacher: 7 })).resolves.toEqual({
        ...before,
        teacher: 7,
      });
      await expect(fees.update({ academy: 0 })).resolves.toEqual({
        teacher: 7,
        academy: 0,
      });
    } finally {
      await fees.update(before);
    }
  });

  it('closes the own published courses of a deleted account, not the drafts', async () => {
    const user = await iam.user.create({
      data: { email: `${randomUUID()}@courses.test`, name: 'Leaving' },
    });
    const published = await readyCourse();
    const draft = await readyCourse();
    await prisma.course.updateMany({
      where: { id: { in: [published.course.id, draft.course.id] } },
      data: { author_id: user.id },
    });
    await publishing.publish(published.course.id, false);

    await app.get(UserService, { strict: false }).softDelete(user.id);
    await app.get(OutboxService, { strict: false }).processWaiting();

    await expect(statusOf(published.course.id)).resolves.toBe('closed');
    await expect(statusOf(draft.course.id)).resolves.toBe('draft');
    await prisma.course.deleteMany({ where: { author_id: user.id } });
    await iam.user.delete({ where: { id: user.id } });
  });
});
