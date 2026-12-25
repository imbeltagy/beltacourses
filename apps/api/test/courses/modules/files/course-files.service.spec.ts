import type { CourseFilesRepository } from '../../../../src/courses/modules/files/course-files.repository';
import { CourseFilesService } from '../../../../src/courses/modules/files/course-files.service';
import type { FileClaims } from '../../../../src/storage/storage.facade';

const image = (name: string) => `![](https://cdn/${name}.png)`;

describe('CourseFilesService', () => {
  const repository = { findUrls: jest.fn() };
  const claims = { imagesByUrl: jest.fn() };
  const service = new CourseFilesService(
    repository as unknown as CourseFilesRepository,
  );
  const read = (markdown: string | null | undefined, courseId?: string) =>
    service.readImages(markdown, {
      claims: claims as unknown as FileClaims,
      userId: 'user-1',
      courseId,
    });
  const taken = { id: 'b', url: 'https://cdn/b.png' };

  beforeEach(() => {
    jest.resetAllMocks();
    repository.findUrls.mockResolvedValue(['https://cdn/a.png']);
    claims.imagesByUrl.mockResolvedValue([taken]);
  });

  it('claims only the images the course does not hold', async () => {
    await expect(
      read(`${image('a')} ${image('b')}`, 'course-1'),
    ).resolves.toEqual({
      urls: ['https://cdn/a.png', 'https://cdn/b.png'],
      uploads: [taken],
    });
    expect(repository.findUrls).toHaveBeenCalledWith('course-1');
    expect(claims.imagesByUrl).toHaveBeenCalledWith(
      { userId: 'user-1', purpose: 'course' },
      ['https://cdn/b.png'],
    );
  });

  it('asks the upload service nothing for held images', async () => {
    await read(image('a'), 'course-1');

    expect(claims.imagesByUrl).not.toHaveBeenCalled();
  });

  it('claims every image of a new course', async () => {
    await read(image('a'));

    expect(repository.findUrls).not.toHaveBeenCalled();
    expect(claims.imagesByUrl).toHaveBeenCalled();
  });

  it('reads nothing from a text left out, and no image from a cleared one', async () => {
    await expect(read(undefined)).resolves.toBe(undefined);
    await expect(read(null)).resolves.toEqual({ urls: [], uploads: [] });
    await expect(read('text', 'course-1')).resolves.toEqual({
      urls: [],
      uploads: [],
    });
    expect(claims.imagesByUrl).not.toHaveBeenCalled();
  });
});
