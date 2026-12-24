import { StorageMapper } from '../../src/storage/storage.mapper';
import { fileRow } from '../helpers/rows';

describe('StorageMapper', () => {
  it('hides who uploaded a file and whether it is used', () => {
    const dto = StorageMapper.toMetadataDto(fileRow({ uploaded_by: 'user-1' }));

    expect(dto).toMatchObject({ id: 'file-1', url: 'https://cdn/x.png' });
    expect(dto).not.toHaveProperty('uploaded_by');
    expect(dto).not.toHaveProperty('linked_at');
  });

  it('describes an uploaded video without its key', () => {
    expect({ ...StorageMapper.toVideoDto(fileRow({ url: null })) }).toEqual({
      id: 'file-1',
      name: 'x.png',
      size: 1,
    });
  });

  it('answers an upload with the id and the url only', () => {
    const dtos = StorageMapper.toUploadedDtos([
      fileRow() as { id: string; url: string },
    ]);

    expect({ ...dtos[0] }).toEqual({ id: 'file-1', url: 'https://cdn/x.png' });
  });
});
