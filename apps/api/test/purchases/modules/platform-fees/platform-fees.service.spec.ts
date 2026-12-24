import type { PlatformFeesRepository } from '../../../../src/purchases/modules/platform-fees/platform-fees.repository';
import { PlatformFeesService } from '../../../../src/purchases/modules/platform-fees/platform-fees.service';

describe('PlatformFeesService', () => {
  const repository = { findAll: jest.fn(), update: jest.fn() };
  const service = new PlatformFeesService(
    repository as unknown as PlatformFeesRepository,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    repository.findAll.mockResolvedValue([
      { seller_type: 'teacher', percent: 20 },
      { seller_type: 'academy', percent: 15 },
    ]);
  });

  it('gives the percent of each seller type', async () => {
    await expect(service.find()).resolves.toEqual({
      teacher: 20,
      academy: 15,
    });
  });

  it.each([
    [{ teacher: 0 }, [{ seller_type: 'teacher', percent: 0 }]],
    [
      { teacher: 1, academy: 100 },
      [
        { seller_type: 'teacher', percent: 1 },
        { seller_type: 'academy', percent: 100 },
      ],
    ],
    [{}, []],
  ])('changes only what %j brings', async (fees, changes) => {
    await service.update(fees);

    expect(repository.update).toHaveBeenCalledWith(changes);
  });
});
