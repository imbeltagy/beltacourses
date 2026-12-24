import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import type { UploadedFile } from '../../storage.types';

/** A file nested in another resource, such as an avatar or a logo. */
export class FileLinkResponseDto implements UploadedFile {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ format: 'uri' })
  @Expose()
  url: string;
}
