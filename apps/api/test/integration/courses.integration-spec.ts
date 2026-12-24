import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ErrorCode } from '@repo/backend/errors';
import { PrismaService } from '@repo/backend/prisma';
import { FileVisibility } from '@repo/db';
import { AppModule } from '../../src/app.module';
import { CourseModulesRepository } from '../../src/courses/modules/course-modules/course-modules.repository';
import { CoursesRepository } from '../../src/courses/modules/course/courses.repository';
import { LecturesRepository } from '../../src/courses/modules/lectures/lectures.repository';
import { OutboxService } from '../../src/events/outbox.service';
import { S3Adapter } from '../../src/storage/s3.adapter';
import { errorWith } from '../helpers/error-with';

const AUTHOR = randomUUID();

const noSales = () => Promise.resolve(false);

describe('Courses (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService['client'];
  let courses: CoursesRepository;
  let modules: CourseModulesRepository;
  let lectures: LecturesRepository;
  let outbox: OutboxService;

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(S3Adapter)
      .useValue({})
      .compile();
    app = fixture.createNestApplication();
    await app.init();

    prisma = fixture.get(PrismaService).client;
    courses = fixture.get(CoursesRepository, { strict: false });
    modules = fixture.get(CourseModulesRepository, { strict: false });
    lectures = fixture.get(LecturesRepository, { strict: false });
    outbox = fixture.get(OutboxService, { strict: false });
  });

  afterAll(async () => {
    await prisma.course.deleteMany({ where: { author_id: AUTHOR } });
    await prisma.fileMetadata.deleteMany({ where: { uploaded_by: AUTHOR } });
    await app.close();
  });

  const upload = async () => {
    const id = randomUUID();
    const url = `https://files.test/${id}.png`;
    await prisma.fileMetadata.create({
      data: {
        id,
        url,
        key: id,
        name: id,
        size: 1,
        mime_type: 'image/png',
        bucket: 'bucket',
        visibility: FileVisibility.public,
        uploaded_by: AUTHOR,
      },
    });
    return { id, url };
  };

  type Upload = Awaited<ReturnType<typeof upload>>;

  const textWith = (...files: Upload[]) => ({
    images: { urls: files.map(({ url }) => url), uploads: files },
  });

  const newCourse = async (introduction: object = {}) =>
    courses.create({
      title: 'Course',
      description: 'About',
      thumbnail: await upload(),
      author_id: AUTHOR,
      academy_id: null,
      ...introduction,
    });

  const stateOf = async ({ id }: Upload) => {
    await outbox.processWaiting();
    const file = await prisma.fileMetadata.findUniqueOrThrow({ where: { id } });
    if (file.deleted_at) return 'released';
    return file.linked_at ? 'linked' : 'unused';
  };

  it('keeps an image until the last text that uses it drops it', async () => {
    const image = await upload();
    const course = await newCourse(textWith(image));
    const module = await modules.create(course.id, { title: 'M' });
    const lecture = await lectures.create(course.id, module.id, {
      title: 'L',
      ...textWith(image),
    });
    await expect(stateOf(image)).resolves.toBe('linked');

    await courses.update(course.id, textWith());
    await expect(stateOf(image)).resolves.toBe('linked');

    await lectures.update(course.id, lecture.id, textWith());
    await expect(stateOf(image)).resolves.toBe('released');
  });

  it('never releases an image that another course adds at the same time', async () => {
    const first = await newCourse();
    const second = await newCourse();

    for (let i = 0; i < 10; i++) {
      const image = await upload();
      await courses.update(first.id, textWith(image));
      await Promise.all([
        courses.update(first.id, textWith()),
        courses.update(second.id, textWith(image)),
      ]);
      await expect(stateOf(image)).resolves.toBe('linked');
    }
  });

  it('releases the files of every lecture of a deleted module', async () => {
    const course = await newCourse();
    const module = await modules.create(course.id, { title: 'M' });
    const [image, video] = [await upload(), await upload()];
    await lectures.create(course.id, module.id, {
      title: 'L',
      video_id: video.id,
      ...textWith(image),
    });

    await expect(modules.delete(course.id, module.id)).resolves.toBe(1);

    await expect(stateOf(image)).resolves.toBe('released');
    await expect(stateOf(video)).resolves.toBe('released');
    await expect(modules.delete(course.id, module.id)).resolves.toBe(0);
  });

  it('creates one course when a form is sent twice at once', async () => {
    const thumbnail = await upload();
    const send = () =>
      courses.create({
        title: 'Course',
        description: 'About',
        thumbnail,
        author_id: AUTHOR,
        academy_id: null,
      });

    const results = await Promise.allSettled([send(), send()]);

    const refused = results.filter((result) => result.status === 'rejected');
    expect(refused).toHaveLength(1);
    expect(refused[0]?.reason).toEqual(errorWith(ErrorCode.FILE_ALREADY_USED));
  });

  it('saves nothing when an image is refused', async () => {
    const course = await newCourse();

    await expect(
      courses.update(course.id, {
        title: 'Changed',
        images: { urls: ['https://evil.example/x.png'], uploads: [] },
      }),
    ).rejects.toThrow(errorWith(ErrorCode.INVALID_CONTENT_IMAGE));

    const saved = await courses.findWithOutline(course.id);
    expect(saved?.title).toBe('Course');
  });

  it('orders what is added at once, and moves lectures between modules', async () => {
    const course = await newCourse();
    const [first, second] = await Promise.all([
      modules.create(course.id, { title: 'A' }),
      modules.create(course.id, { title: 'B' }),
    ]);
    const added = await Promise.all(
      ['1', '2', '3'].map((title) =>
        lectures.create(course.id, first.id, { title }),
      ),
    );
    expect(added.map(({ position }) => position).sort()).toEqual([0, 1, 2]);

    const [one, two, three] = added.map(({ id }) => id) as [
      string,
      string,
      string,
    ];
    const order = [
      { id: second.id, lecture_ids: [three, one] },
      { id: first.id, lecture_ids: [two] },
    ];
    await expect(modules.reorder(course.id, order)).resolves.toBe(true);

    const saved = await courses.findWithOutline(course.id);
    expect(
      saved?.modules.map((module) => ({
        id: module.id,
        lecture_ids: module.lectures.map(({ id }) => id),
      })),
    ).toEqual(order);

    await lectures.delete(course.id, two);
    await expect(modules.reorder(course.id, order)).resolves.toBe(false);
  });

  it('reads a deleted course as not found', async () => {
    const course = await newCourse();
    await expect(
      courses.softDelete(course.id, noSales),
    ).resolves.toBeUndefined();

    await expect(courses.softDelete(course.id, noSales)).rejects.toThrow(
      errorWith(ErrorCode.COURSE_NOT_FOUND),
    );
    await expect(courses.setPrice(course.id, 100)).resolves.toBe(0);
    await expect(courses.findWithOutline(course.id)).resolves.toBeNull();
    await expect(modules.create(course.id, { title: 'M' })).rejects.toThrow(
      errorWith(ErrorCode.COURSE_NOT_FOUND),
    );
  });
});
