import type { PurchasesFacade } from '../../../../src/purchases/purchases.facade';
import type { AcademiesFacade } from '../../../../src/academies/academies.facade';
import type { PublishingRepository } from '../../../../src/courses/modules/publishing/publishing.repository';
import { PublishingService } from '../../../../src/courses/modules/publishing/publishing.service';
import { courseRow } from '../../../helpers/rows';

describe('PublishingService', () => {
  const repository = {
    findLectureState: jest.fn(),
    publish: jest.fn(),
    unpublish: jest.fn(),
    close: jest.fn(),
  };
  const academies = { findProfitShare: jest.fn() };
  const purchases = { hasSales: jest.fn() };
  const service = new PublishingService(
    repository as unknown as PublishingRepository,
    academies as unknown as AcademiesFacade,
    purchases as unknown as PurchasesFacade,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    repository.findLectureState.mockResolvedValue({
      count: 1,
      empty_ids: ['lecture-1'],
    });
    academies.findProfitShare.mockResolvedValue(null);
  });

  const written = courseRow({ academy_id: 'academy-1' });

  it('tells what a draft still needs', async () => {
    await expect(service.findPublishState(written)).resolves.toEqual({
      missing_to_publish: ['price', 'lecture_content', 'profit_share'],
      empty_lecture_ids: ['lecture-1'],
    });
    expect(academies.findProfitShare).toHaveBeenCalledWith(
      'academy-1',
      'user-1',
    );
  });

  it.each(['published', 'closed'] as const)(
    'asks nothing of a %s course',
    async (status) => {
      await expect(
        service.findPublishState(courseRow({ status })),
      ).resolves.toEqual({ missing_to_publish: [], empty_lecture_ids: [] });
    },
  );

  it.each([
    ['a teacher without a share', written, null, true],
    ['a teacher with a share of nothing', written, 0, false],
    ["a teacher's own course", courseRow(), null, false],
    [
      "a course of the academy's staff",
      courseRow({ academy_id: 'academy-1', author_id: null }),
      null,
      false,
    ],
  ])('publishes %s, lacking a share: %s', async (_, course, share, lacks) => {
    academies.findProfitShare.mockResolvedValue(share);

    await service.publish(course);

    expect(repository.publish).toHaveBeenCalledWith('course-1', lacks);
  });

  it('passes on back to draft and close', async () => {
    await service.unpublish('course-1');
    await service.close('course-1');

    expect(repository.unpublish).toHaveBeenCalledWith(
      'course-1',
      expect.any(Function),
    );
    expect(repository.close).toHaveBeenCalledWith('course-1');
  });
});
