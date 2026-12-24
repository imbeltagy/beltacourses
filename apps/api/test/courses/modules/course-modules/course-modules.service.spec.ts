import { ErrorCode } from '@repo/backend/errors';
import type { CourseModulesRepository } from '../../../../src/courses/modules/course-modules/course-modules.repository';
import { CourseModulesService } from '../../../../src/courses/modules/course-modules/course-modules.service';
import type { OutboxService } from '../../../../src/events/outbox.service';
import { errorWith } from '../../../helpers/error-with';

describe('CourseModulesService', () => {
  const repository = {
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    reorder: jest.fn(),
  };
  const outbox = { deliver: jest.fn() };
  const service = new CourseModulesService(
    repository as unknown as CourseModulesRepository,
    outbox as unknown as OutboxService,
  );

  beforeEach(() => jest.clearAllMocks());

  it('creates a module in the course', async () => {
    await service.create('course-1', { title: 'M' });

    expect(repository.create).toHaveBeenCalledWith('course-1', {
      title: 'M',
      description: undefined,
    });
  });

  it('updates a module, or says it is gone', async () => {
    repository.update.mockResolvedValueOnce({ id: 'module-1' });
    await expect(
      service.update('module-1', { description: null }),
    ).resolves.toEqual({ id: 'module-1' });

    repository.update.mockResolvedValueOnce(null);
    await expect(service.update('module-1', {})).rejects.toThrow(
      errorWith(ErrorCode.COURSE_MODULE_NOT_FOUND),
    );
  });

  it('delivers the released files after a delete', async () => {
    repository.delete.mockResolvedValueOnce(1);
    await service.delete('course-1', 'module-1');
    expect(outbox.deliver).toHaveBeenCalledTimes(1);

    repository.delete.mockResolvedValueOnce(0);
    await expect(service.delete('course-1', 'module-1')).rejects.toThrow(
      errorWith(ErrorCode.COURSE_MODULE_NOT_FOUND),
    );
  });

  it('refuses an order that is out of date', async () => {
    repository.reorder.mockResolvedValueOnce(true);
    await expect(service.reorder('course-1', [])).resolves.toBeUndefined();

    repository.reorder.mockResolvedValueOnce(false);
    await expect(service.reorder('course-1', [])).rejects.toThrow(
      errorWith(ErrorCode.COURSE_OUTLINE_CHANGED),
    );
  });
});
