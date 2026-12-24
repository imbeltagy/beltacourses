import { AcademiesFacade } from '../../src/academies/academies.facade';
import type { AcademiesService } from '../../src/academies/modules/academy/academies.service';

describe('AcademiesFacade', () => {
  it('finds the names of academies', async () => {
    const names = [{ id: 'academy-1', name: 'Belta Academy' }];
    const service = { findNames: jest.fn().mockResolvedValue(names) };
    const facade = new AcademiesFacade(service as unknown as AcademiesService);

    await expect(facade.findNames(['academy-1'])).resolves.toBe(names);
    expect(service.findNames).toHaveBeenCalledWith(['academy-1']);
  });
});
