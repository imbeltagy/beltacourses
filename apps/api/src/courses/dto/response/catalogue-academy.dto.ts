import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { FileLinkResponseDto } from '../../../storage/dto/response/file-link.dto';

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
  @Expose()
  @Type(() => FileLinkResponseDto)
  logo: FileLinkResponseDto | null;

  @ApiProperty({ type: 'integer', description: 'Published courses.' })
  @Expose()
  courses_count: number;
}
