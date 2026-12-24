import { ApiProperty } from '@nestjs/swagger';
import {
  ListResponseDto,
  PaginationMetadataDto,
} from '@repo/backend/pagination';
import { Expose, Type } from 'class-transformer';
import { CatalogueTeacherResponseDto } from './catalogue-teacher.dto';

export class ListCatalogueTeachersResponseDto implements ListResponseDto<CatalogueTeacherResponseDto> {
  @ApiProperty({ type: [CatalogueTeacherResponseDto] })
  @Expose()
  @Type(() => CatalogueTeacherResponseDto)
  data: CatalogueTeacherResponseDto[];

  @ApiProperty({ type: PaginationMetadataDto })
  @Expose()
  @Type(() => PaginationMetadataDto)
  meta: PaginationMetadataDto;
}
