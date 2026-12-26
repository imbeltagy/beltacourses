import type { PurchasesFacade } from '../../../../src/purchases/purchases.facade';
import { ErrorCode } from '@repo/backend/errors';
import { AcademyRole, Role } from '../../../../src/iam/prisma/generated/enums';
import type { AcademiesFacade } from '../../../../src/iam/academies.facade';
import type { RequestUser } from '../../../../src/iam/types/auth.types';
import type { CourseNamesService } from '../../../../src/courses/modules/course/course-names.service';
import type { CoursesRepository } from '../../../../src/courses/modules/course/courses.repository';
import { CoursesService } from '../../../../src/courses/modules/course/courses.service';
import type { CourseFilesService } from '../../../../src/courses/modules/files/course-files.service';
import type { OutboxService } from '../../../../src/events/outbox.service';
import type { StorageFacade } from '../../../../src/storage/storage.facade';
import { errorWith } from '../../../helpers/error-with';
import { academyRow, courseRow } from '../../../helpers/rows';

const thumbnail = { id: 'new-thumbnail', url: 'https://cdn/new.png' };
const images = { urls: [], uploads: [] };
const names = { author: { id: 'user-1', name: 'Jane' }, academy: null };

const counted = (overrides = {}) => ({
  ...courseRow(overrides),
  _count: { lectures: 2 },
});
const writer = {
  id: 'user-1',
  role: Role.teacher,
  permissions: [],
} as unknown as RequestUser;

describe('CoursesService', () => {
  let repository: Record<
    | 'create'
    | 'findWithOutline'
    | 'findMany'
    | 'update'
    | 'setPrice'
    | 'softDelete',
    jest.Mock
  >;
  let files: Record<'readImages', jest.Mock>;
  let claims: Record<'image' | 'video', jest.Mock>;
  let storage: { signPlaybackUrl: jest.Mock; saving: jest.Mock };
  let outbox: { deliver: jest.Mock };
  let academies: { findRoles: jest.Mock };
  let purchases: { hasSales: jest.Mock };
  let service: CoursesService;

  beforeEach(() => {
    repository = {
      create: jest.fn().mockResolvedValue(courseRow()),
      findWithOutline: jest.fn(),
      findMany: jest.fn().mockResolvedValue({ items: [counted()], total: 1 }),
      update: jest.fn().mockResolvedValue(courseRow()),
      setPrice: jest.fn().mockResolvedValue(1),
      softDelete: jest.fn(),
    };
    files = {
      readImages: jest.fn((text?: string | null) =>
        Promise.resolve(text === undefined ? undefined : images),
      ),
    };
    claims = {
      image: jest.fn().mockResolvedValue(thumbnail),
      video: jest.fn().mockResolvedValue(undefined),
    };
    storage = {
      signPlaybackUrl: jest.fn(),
      saving: jest.fn((save: (c: unknown) => unknown) => save(claims)),
    };
    outbox = { deliver: jest.fn() };
    academies = { findRoles: jest.fn().mockResolvedValue([]) };
    purchases = { hasSales: jest.fn().mockResolvedValue(false) };
    service = new CoursesService(
      repository as unknown as CoursesRepository,
      files as unknown as CourseFilesService,
      {
        loadFor: () => Promise.resolve(() => names),
      } as unknown as CourseNamesService,
      storage as unknown as StorageFacade,
      outbox as unknown as OutboxService,
      academies as unknown as AcademiesFacade,
      purchases as unknown as PurchasesFacade,
    );
  });

  describe('create', () => {
    const dto = {
      title: 'Algebra',
      description: 'From zero',
      thumbnail_id: 'new-thumbnail',
    };
    const accessAs = (role: AcademyRole) => ({ academy: academyRow(), role });

    it("makes the caller's own course", async () => {
      await expect(service.create('user-1', dto, null)).resolves.toEqual({
        ...courseRow(),
        ...names,
      });

      expect(repository.create).toHaveBeenCalledWith({
        title: 'Algebra',
        description: 'From zero',
        introduction: undefined,
        intro_video_id: undefined,
        thumbnail,
        images: undefined,
        author_id: 'user-1',
        academy_id: null,
      });
      expect(claims.image).toHaveBeenCalledWith(
        { userId: 'user-1', purpose: 'course' },
        'new-thumbnail',
      );
      expect(outbox.deliver).toHaveBeenCalled();
    });

    it.each([
      [AcademyRole.teacher, 'user-1'],
      [AcademyRole.academy_moderator, null],
      [AcademyRole.owner, null],
    ])('of an academy, by its %s, has the author %s', async (role, author) => {
      await service.create('user-1', dto, accessAs(role));

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ author_id: author, academy_id: 'academy-1' }),
      );
    });

    it('checks the intro video and the images', async () => {
      await service.create(
        'user-1',
        { ...dto, intro_video_id: 'video-1', introduction: 'Hi' },
        null,
      );

      expect(claims.video).toHaveBeenCalledWith(
        { userId: 'user-1', purpose: 'course' },
        'video-1',
      );
      expect(files.readImages).toHaveBeenCalledWith(
        'Hi',
        expect.objectContaining({ userId: 'user-1' }),
      );
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ images, intro_video_id: 'video-1' }),
      );
    });
  });

  describe('update', () => {
    const current = courseRow({ intro_video_id: 'video-1' });

    it('does not check files that did not change', async () => {
      await service.update(current, 'user-2', {
        thumbnail_id: 'thumbnail-1',
        intro_video_id: 'video-1',
      });

      expect(claims.image).not.toHaveBeenCalled();
      expect(claims.video).not.toHaveBeenCalled();
      expect(repository.update).toHaveBeenCalledWith('course-1', {
        thumbnail: undefined,
        intro_video_id: undefined,
        images: undefined,
      });
      expect(outbox.deliver).toHaveBeenCalled();
    });

    it('checks new files as uploads of the caller', async () => {
      await service.update(current, 'user-2', {
        thumbnail_id: 'new-thumbnail',
        intro_video_id: 'video-2',
      });

      expect(claims.image).toHaveBeenCalledWith(
        { userId: 'user-2', purpose: 'course' },
        'new-thumbnail',
      );
      expect(claims.video).toHaveBeenCalledWith(
        { userId: 'user-2', purpose: 'course' },
        'video-2',
      );
      expect(repository.update).toHaveBeenCalledWith(
        'course-1',
        expect.objectContaining({ thumbnail, intro_video_id: 'video-2' }),
      );
    });

    it('drops the images of a cleared introduction', async () => {
      await service.update(current, 'user-1', { introduction: null });

      expect(files.readImages).toHaveBeenCalledWith(
        null,
        expect.objectContaining({ userId: 'user-1' }),
      );
      expect(repository.update).toHaveBeenCalledWith(
        'course-1',
        expect.objectContaining({ introduction: null, images }),
      );
    });

    it('removes the intro video', async () => {
      await service.update(current, 'user-1', { intro_video_id: null });

      expect(claims.video).not.toHaveBeenCalled();
      expect(repository.update).toHaveBeenCalledWith(
        'course-1',
        expect.objectContaining({ intro_video_id: null }),
      );
    });
  });

  describe('lists', () => {
    const query = { page: 2, limit: 5 };

    it('adds the names, the lecture count, what the caller may do and the page', async () => {
      await expect(service.list(writer, query)).resolves.toEqual({
        data: [
          {
            ...counted(),
            ...names,
            lecture_count: 2,
            permissions: expect.arrayContaining([
              'courses:publish',
            ]) as string[],
          },
        ],
        meta: { total: 1, page: 2, limit: 5 },
      });
      expect(academies.findRoles).not.toHaveBeenCalled();
    });

    it('asks once for the roles in the academies of the list', async () => {
      repository.findMany.mockResolvedValue({
        items: [
          counted({ academy_id: 'academy-1' }),
          counted({ academy_id: 'academy-1', id: 'course-2' }),
        ],
        total: 2,
      });
      academies.findRoles.mockResolvedValue([
        { academy_id: 'academy-1', role: AcademyRole.teacher },
      ]);

      const { data } = await service.list(writer, query);

      expect(academies.findRoles).toHaveBeenCalledTimes(1);
      expect(academies.findRoles).toHaveBeenCalledWith('user-1', ['academy-1']);
      expect(data[1]?.permissions).toEqual([
        'courses:read',
        'courses:read_content',
        'courses:update',
      ]);
    });

    it('of a writer holds only their courses', async () => {
      await service.listWrittenBy(writer, query);

      expect(repository.findMany).toHaveBeenCalledWith({
        ...query,
        author_id: 'user-1',
      });
    });

    it.each([
      [AcademyRole.owner, 'user-9'],
      [AcademyRole.academy_moderator, 'user-9'],
      [AcademyRole.teacher, 'user-1'],
    ])(
      'of an academy, for its %s filtering by user-9, has the author %s',
      async (role, author) => {
        await service.listOfAcademy({ academy: academyRow(), role }, writer, {
          ...query,
          author_id: 'user-9',
        });

        expect(repository.findMany).toHaveBeenCalledWith({
          ...query,
          academy_id: 'academy-1',
          author_id: author,
        });
      },
    );
  });

  it('findDetails throws for a course that was just deleted', async () => {
    repository.findWithOutline.mockResolvedValue(null);

    await expect(service.findDetails('course-1')).rejects.toThrow(
      errorWith(ErrorCode.COURSE_NOT_FOUND),
    );
  });

  it('setPrice throws for a course that was just deleted', async () => {
    repository.setPrice.mockResolvedValue(0);

    await expect(service.setPrice('course-1', 0)).rejects.toThrow(
      errorWith(ErrorCode.COURSE_NOT_FOUND),
    );
  });

  it('gives the delete the question about sales', async () => {
    await service.softDelete('course-1');
    const [id, hasSales] = repository.softDelete.mock.calls[0] as [
      string,
      () => Promise<boolean>,
    ];

    expect(id).toBe('course-1');
    await expect(hasSales()).resolves.toBe(false);
    expect(purchases.hasSales).toHaveBeenCalledWith('course-1');
  });

  it('signs the intro video, when there is one', async () => {
    const playback = { url: 'https://signed', expires_at: new Date() };
    storage.signPlaybackUrl.mockResolvedValue(playback);

    await expect(
      service.signIntroVideo(courseRow({ intro_video_id: 'video-1' })),
    ).resolves.toBe(playback);
    await expect(service.signIntroVideo(courseRow())).rejects.toThrow(
      errorWith(ErrorCode.VIDEO_NOT_FOUND),
    );
  });
});
