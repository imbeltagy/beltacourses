import { ErrorCode } from '@repo/backend/errors';
import type { StorageFacade } from '../../../../src/storage/storage.facade';
import type { AcademiesRepository } from '../../../../src/academies/modules/academy/academies.repository';
import { AcademiesService } from '../../../../src/academies/modules/academy/academies.service';
import { errorWith } from '../../../helpers/error-with';
import { academyRow } from '../../../helpers/rows';

const logoFile = {
  buffer: Buffer.from('logo'),
  originalname: 'logo.png',
  size: 4,
};

describe('AcademiesService', () => {
  let repository: Record<
    'create' | 'findMany' | 'update' | 'findPublic' | 'findById',
    jest.Mock
  >;
  let storage: { uploadLinkedImage: jest.Mock; release: jest.Mock };
  let service: AcademiesService;

  beforeEach(() => {
    repository = {
      create: jest.fn().mockResolvedValue(academyRow()),
      findMany: jest.fn(),
      findPublic: jest
        .fn()
        .mockResolvedValue({ items: [academyRow()], total: 1 }),
      findById: jest.fn().mockResolvedValue(academyRow()),
      update: jest.fn().mockResolvedValue(academyRow()),
    };
    storage = {
      uploadLinkedImage: jest.fn().mockResolvedValue({ id: 'new-logo' }),
      release: jest.fn().mockResolvedValue(undefined),
    };
    service = new AcademiesService(
      repository as unknown as AcademiesRepository,
      storage as unknown as StorageFacade,
    );
  });

  describe('create', () => {
    it('makes the caller the owner', async () => {
      await service.create('user-1', { name: 'A', description: 'About' });

      expect(repository.create).toHaveBeenCalledWith('user-1', {
        name: 'A',
        description: 'About',
        logo_id: undefined,
      });
      expect(storage.uploadLinkedImage).not.toHaveBeenCalled();
    });

    it('uploads the logo and attaches it', async () => {
      await service.create('user-1', { name: 'A' }, logoFile);

      expect(repository.create).toHaveBeenCalledWith(
        'user-1',
        expect.objectContaining({ logo_id: 'new-logo' }),
      );
    });

    it('removes the uploaded logo when the write fails', async () => {
      repository.create.mockRejectedValue(new Error('db down'));

      await expect(
        service.create('user-1', { name: 'A' }, logoFile),
      ).rejects.toThrow('db down');
      expect(storage.release).toHaveBeenCalledWith(['new-logo']);
    });
  });

  it('refuses a deleted owner and removes the uploaded logo', async () => {
    repository.create.mockResolvedValue(null);

    await expect(
      service.create('user-1', { name: 'A' }, logoFile),
    ).rejects.toThrow(errorWith(ErrorCode.USER_NOT_FOUND));
    expect(storage.release).toHaveBeenCalledWith(['new-logo']);
  });

  it('list returns the rows with the page metadata', async () => {
    const query = { page: 2, limit: 5, search: 'belta' };
    repository.findMany.mockResolvedValue({ items: [academyRow()], total: 6 });

    await expect(service.list(query)).resolves.toEqual({
      data: [academyRow()],
      meta: { total: 6, page: 2, limit: 5 },
    });
    expect(repository.findMany).toHaveBeenCalledWith(query);
  });

  describe('update', () => {
    it('clears the description and leaves the rest alone', async () => {
      await service.update(academyRow({ logo_id: 'old-logo' }), {
        description: null,
      });

      expect(repository.update).toHaveBeenCalledWith('academy-1', {
        name: undefined,
        description: null,
        logo_id: undefined,
      });
      expect(storage.release).not.toHaveBeenCalled();
    });

    it('replaces the logo and removes the old file', async () => {
      await service.update(academyRow({ logo_id: 'old-logo' }), {}, logoFile);

      expect(repository.update).toHaveBeenCalledWith(
        'academy-1',
        expect.objectContaining({ logo_id: 'new-logo' }),
      );
      expect(storage.release.mock.calls).toEqual([[['old-logo']]]);
    });

    it('keeps the old logo and removes the new one when the write fails', async () => {
      repository.update.mockRejectedValue(new Error('db down'));

      await expect(
        service.update(academyRow({ logo_id: 'old-logo' }), {}, logoFile),
      ).rejects.toThrow('db down');
      expect(storage.release.mock.calls).toEqual([[['new-logo']]]);
    });
  });

  it('pages the public academies and finds one', async () => {
    await expect(
      service.listPublic(['academy-1'], { page: 1, limit: 5 }),
    ).resolves.toEqual({
      data: [academyRow()],
      meta: { total: 1, page: 1, limit: 5 },
    });
    await expect(service.findById('academy-1')).resolves.toEqual(academyRow());
  });
});
