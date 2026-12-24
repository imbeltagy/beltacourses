import { ApiProperty } from '@nestjs/swagger';
import {
  ListResponseDto,
  PaginationMetadataDto,
} from '@repo/backend/pagination';
import { Expose, Type } from 'class-transformer';
import { CatalogueAcademyResponseDto } from './catalogue-academy.dto';

export class ListCatalogueAcademiesResponseDto implements ListResponseDto<CatalogueAcademyResponseDto> {
  @ApiProperty({ type: [CatalogueAcademyResponseDto] })
  @Expose()
  @Type(() => CatalogueAcademyResponseDto)
  data: CatalogueAcademyResponseDto[];

  @ApiProperty({ type: PaginationMetadataDto })
  @Expose()
  @Type(() => PaginationMetadataDto)
  meta: PaginationMetadataDto;
}
