import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import {
  ExposeFileLink,
  FileLinkResponseDto,
} from '../../../storage/dto/response/file-link.dto';

export class CatalogueAcademyResponseDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'Belta Academy' })
  @Expose()
  name: string;

  @ApiProperty({ nullable: true, type: String })
  @Expose()
  description: string | null;

  @ApiProperty({ nullable: true, type: () => FileLinkResponseDto })
  @ExposeFileLink('logo')
  logo: FileLinkResponseDto | null;

  @ApiProperty({ type: 'integer', description: 'Published courses.' })
  @Expose()
  courses_count: number;
}
