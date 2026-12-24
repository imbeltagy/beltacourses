import { StorageFacade } from '../../src/storage/storage.facade';
import type { StorageRepository } from '../../src/storage/storage.repository';
import type { StorageService } from '../../src/storage/storage.service';

describe('StorageFacade', () => {
  const storage = { uploadLinkedImage: jest.fn(), signPlaybackUrl: jest.fn() };
  const repository = {
    findByIds: jest.fn(),
    findByUrls: jest.fn(),
    release: jest.fn(),
  };
  const facade = new StorageFacade(
    storage as unknown as StorageService,
    repository as unknown as StorageRepository,
  );

  it('delegates to the service and the repository', async () => {
    await facade.signPlaybackUrl('a');
    await facade.findByIds(['a']);
    await facade.findByUrls(['u']);

    expect(storage.signPlaybackUrl).toHaveBeenCalledWith('a');
    expect(repository.findByIds).toHaveBeenCalledWith(['a']);
    expect(repository.findByUrls).toHaveBeenCalledWith(['u']);
  });

  it('releases as of now', async () => {
    await facade.release(['a']);

    expect(repository.release).toHaveBeenCalledWith(['a'], expect.any(Date));
  });
});
