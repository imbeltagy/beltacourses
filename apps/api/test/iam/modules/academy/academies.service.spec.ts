import { ErrorCode } from '@repo/backend/errors';
import type { OutboxService } from '../../../../src/events/outbox.service';
import type { StorageFacade } from '../../../../src/storage/storage.facade';
import type { AcademiesRepository } from '../../../../src/iam/modules/academy/academies.repository';
import { AcademiesService } from '../../../../src/iam/modules/academy/academies.service';
import { errorWith } from '../../../helpers/error-with';
import { academyRow } from '../../../helpers/rows';

const image = { id: 'new-logo', url: 'url' };
const linked = {
  name: 'files.linked',
  payload: { file_ids: ['new-logo'] },
};

describe('AcademiesService', () => {
  let repository: Record<
    'create' | 'findMany' | 'update' | 'findPublic' | 'findById',
    jest.Mock
  >;
  let claims: { image: jest.Mock };
  let storage: { saving: jest.Mock };
  let outbox: { deliver: jest.Mock };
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
    claims = { image: jest.fn().mockResolvedValue(image) };
    storage = {
      saving: jest.fn((save: (c: unknown) => unknown) => save(claims)),
    };
    outbox = { deliver: jest.fn() };
    service = new AcademiesService(
      repository as unknown as AcademiesRepository,
      storage as unknown as StorageFacade,
      outbox as unknown as OutboxService,
    );
  });

  describe('create', () => {
    it('makes the caller the owner', async () => {
      await service.create('user-1', { name: 'A', description: 'About' });

      expect(repository.create).toHaveBeenCalledWith(
        'user-1',
        { name: 'A', description: 'About' },
        [],
      );
      expect(claims.image).not.toHaveBeenCalled();
    });

    it('attaches the logo the caller uploaded, and links it', async () => {
      await service.create('user-1', { name: 'A', logo_id: 'new-logo' });

      expect(claims.image).toHaveBeenCalledWith(
        { userId: 'user-1', purpose: 'logo' },
        'new-logo',
      );
      expect(repository.create).toHaveBeenCalledWith(
        'user-1',
        expect.objectContaining({ logo_id: 'new-logo', logo_url: 'url' }),
        [linked],
      );
      expect(outbox.deliver).toHaveBeenCalled();
    });

    it('writes nothing when the logo cannot be checked', async () => {
      claims.image.mockRejectedValue(new Error('down'));

      await expect(
        service.create('user-1', { name: 'A', logo_id: 'new-logo' }),
      ).rejects.toThrow('down');
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('refuses a deleted owner', async () => {
      repository.create.mockResolvedValue(null);

      await expect(service.create('user-1', { name: 'A' })).rejects.toThrow(
        errorWith(ErrorCode.USER_NOT_FOUND),
      );
    });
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
    const academy = academyRow({ logo_id: 'old-logo' });

    it.each([undefined, 'old-logo'])(
      'clears the description and leaves the logo %s alone',
      async (logo_id) => {
        await service.update(academy, { description: null, logo_id }, 'user-1');

        expect(repository.update).toHaveBeenCalledWith(
          'academy-1',
          { description: null },
          [],
        );
        expect(claims.image).not.toHaveBeenCalled();
      },
    );

    it('replaces the logo and releases the old file', async () => {
      await service.update(academy, { logo_id: 'new-logo' }, 'user-1');

      expect(repository.update).toHaveBeenCalledWith(
        'academy-1',
        expect.objectContaining({ logo_id: 'new-logo', logo_url: 'url' }),
        [
          linked,
          { name: 'files.released', payload: { file_ids: ['old-logo'] } },
        ],
      );
      expect(outbox.deliver).toHaveBeenCalled();
    });

    it('removes the logo and releases its file', async () => {
      await service.update(academy, { logo_id: null }, 'user-1');

      expect(claims.image).not.toHaveBeenCalled();
      expect(repository.update).toHaveBeenCalledWith(
        'academy-1',
        { logo_id: null, logo_url: null },
        [{ name: 'files.released', payload: { file_ids: ['old-logo'] } }],
      );
      expect(outbox.deliver).toHaveBeenCalled();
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
