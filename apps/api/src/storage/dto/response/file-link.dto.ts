import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import type { FileLink } from '@repo/backend/uploads-contract';
import { Expose, plainToInstance, Transform } from 'class-transformer';

/** A file nested in another resource, such as an avatar or a logo. */
export class FileLinkResponseDto implements FileLink {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ format: 'uri' })
  @Expose()
  url: string;
}

/** A nested file a row keeps as `<field>_id` and `<field>_url`. */
export function ExposeFileLink(field: 'avatar' | 'logo') {
  return applyDecorators(
    Expose(),
    Transform(({ obj }: { obj: Record<string, unknown> }) => {
      const id = obj[`${field}_id`];
      const url = obj[`${field}_url`];
      return id && url
        ? plainToInstance(
            FileLinkResponseDto,
            { id, url },
            { excludeExtraneousValues: true },
          )
        : null;
    }),
  );
}
