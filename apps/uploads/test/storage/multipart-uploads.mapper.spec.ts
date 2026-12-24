import { FileStatus } from '../../generated/prisma/client';
import { MultipartUploadsMapper } from '../../src/storage/multipart-uploads.mapper';
import { fileRow } from '../helpers/rows';

describe('MultipartUploadsMapper', () => {
  it('shows which parts arrived, and nothing about S3', () => {
    const dto = MultipartUploadsMapper.toDto({
      ...fileRow({ status: FileStatus.uploading, size: 5n * 1024n ** 3n }),
      multipart_upload: {
        file_id: 'file-1',
        s3_upload_id: 's3-1',
        part_size: 8,
        last_activity_at: new Date(),
        aborting_at: null,
        parts: [{ file_id: 'file-1', part_number: 2, etag: 'e' }],
      },
    });

    expect({ ...dto }).toEqual({
      id: 'file-1',
      name: 'x.png',
      size: 5 * 1024 ** 3,
      status: 'uploading',
      part_size: 8,
      uploaded_parts: [2],
    });
  });

  it('has no parts for a file that is ready', () => {
    expect(
      MultipartUploadsMapper.toDto({ ...fileRow(), multipart_upload: null }),
    ).toMatchObject({ status: 'ready', part_size: null, uploaded_parts: [] });
  });
});
