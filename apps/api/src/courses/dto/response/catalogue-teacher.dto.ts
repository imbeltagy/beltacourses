import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import {
  ExposeFileLink,
  FileLinkResponseDto,
} from '../../../storage/dto/response/file-link.dto';

export class CatalogueProfileDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'Jane Doe' })
  @Expose()
  name: string;

  @ApiProperty({ nullable: true, type: () => FileLinkResponseDto })
  @ExposeFileLink('avatar')
  avatar: FileLinkResponseDto | null;
}

export class CatalogueTeacherResponseDto extends CatalogueProfileDto {
  @ApiProperty({ nullable: true, type: String })
  @Expose()
  bio: string | null;

  @ApiProperty({ type: 'integer', description: 'Published courses.' })
  @Expose()
  courses_count: number;
}
