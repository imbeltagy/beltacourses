import { ErrorCode } from '@repo/backend/errors';
import type { CourseFilesService } from '../../../../src/courses/modules/files/course-files.service';
import type { LecturesRepository } from '../../../../src/courses/modules/lectures/lectures.repository';
import { LecturesService } from '../../../../src/courses/modules/lectures/lectures.service';
import type { OutboxService } from '../../../../src/events/outbox.service';
import type { StorageFacade } from '../../../../src/storage/storage.facade';
import { errorWith } from '../../../helpers/error-with';
import { lectureRow } from '../../../helpers/rows';

const images = { urls: [], uploads: [] };

describe('LecturesService', () => {
  const repository = {
    create: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };
  const files = { readImages: jest.fn() };
  const claims = { video: jest.fn() };
  const storage = { signPlaybackUrl: jest.fn(), saving: jest.fn() };
  const outbox = { deliver: jest.fn() };
  const service = new LecturesService(
    repository as unknown as LecturesRepository,
    files as unknown as CourseFilesService,
    storage as unknown as StorageFacade,
    outbox as unknown as OutboxService,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    storage.saving.mockImplementation((save: (c: unknown) => unknown) =>
      save(claims),
    );
    files.readImages.mockImplementation((text?: string) =>
      Promise.resolve(text === undefined ? undefined : images),
    );
    repository.create.mockResolvedValue(lectureRow());
    repository.findById.mockResolvedValue(lectureRow({ video_id: 'video-1' }));
    repository.update.mockResolvedValue(lectureRow());
    repository.delete.mockResolvedValue(1);
  });

  it('creates a lecture with the files of the caller', async () => {
    await service.create(
      { courseId: 'course-1', moduleId: 'module-1' },
      'user-1',
      { title: 'L', content: 'text', video_id: 'video-2' },
    );

    expect(claims.video).toHaveBeenCalledWith(
      { userId: 'user-1', purpose: 'course' },
      'video-2',
    );
    expect(files.readImages).toHaveBeenCalledWith('text', {
      claims,
      userId: 'user-1',
      courseId: 'course-1',
    });
    expect(repository.create).toHaveBeenCalledWith('course-1', 'module-1', {
      title: 'L',
      content: 'text',
      video_id: 'video-2',
      images,
    });
    expect(outbox.deliver).toHaveBeenCalled();
  });

  it('does not touch the video and the images that were not sent', async () => {
    await service.update('lecture-1', 'user-1', { title: 'L' });

    expect(claims.video).not.toHaveBeenCalled();
    expect(repository.update).toHaveBeenCalledWith('course-1', 'lecture-1', {
      title: 'L',
      video_id: undefined,
      images: undefined,
    });
  });

  it.each([
    ['the current video', 'video-1', undefined, 0],
    ['a new video', 'video-2', 'video-2', 1],
    ['no video', null, null, 0],
  ])('updates with %s', async (_, sent, saved, checks) => {
    await service.update('lecture-1', 'user-1', { video_id: sent });

    expect(claims.video).toHaveBeenCalledTimes(checks);
    expect(repository.update).toHaveBeenCalledWith(
      'course-1',
      'lecture-1',
      expect.objectContaining({ video_id: saved }),
    );
  });

  it('says when the lecture is gone', async () => {
    const gone = errorWith(ErrorCode.LECTURE_NOT_FOUND);
    repository.update.mockResolvedValue(null);
    repository.delete.mockResolvedValue(0);

    await expect(service.update('lecture-1', 'user-1', {})).rejects.toThrow(
      gone,
    );
    await expect(service.delete('course-1', 'lecture-1')).rejects.toThrow(gone);
    expect(outbox.deliver).not.toHaveBeenCalled();

    repository.findById.mockResolvedValue(null);
    await expect(service.findById('lecture-1')).rejects.toThrow(gone);
  });

  it('delivers the released files after a delete', async () => {
    await service.delete('course-1', 'lecture-1');

    expect(outbox.deliver).toHaveBeenCalled();
  });

  it('signs the video, when there is one', async () => {
    const playback = { url: 'https://signed', expires_at: new Date() };
    storage.signPlaybackUrl.mockResolvedValue(playback);

    await expect(service.signVideo('lecture-1')).resolves.toBe(playback);
    expect(storage.signPlaybackUrl).toHaveBeenCalledWith('video-1');

    repository.findById.mockResolvedValue(lectureRow());
    await expect(service.signVideo('lecture-1')).rejects.toThrow(
      errorWith(ErrorCode.VIDEO_NOT_FOUND),
    );
  });
});
