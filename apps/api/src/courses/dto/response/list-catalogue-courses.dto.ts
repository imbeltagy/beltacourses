import { ApiProperty } from '@nestjs/swagger';
import {
  ListResponseDto,
  PaginationMetadataDto,
} from '@repo/backend/pagination';
import { Expose, Type } from 'class-transformer';
import { CatalogueCourseResponseDto } from './catalogue-course.dto';

export class ListCatalogueCoursesResponseDto implements ListResponseDto<CatalogueCourseResponseDto> {
  @ApiProperty({ type: [CatalogueCourseResponseDto] })
  @Expose()
  @Type(() => CatalogueCourseResponseDto)
  data: CatalogueCourseResponseDto[];

  @ApiProperty({ type: PaginationMetadataDto })
  @Expose()
  @Type(() => PaginationMetadataDto)
  meta: PaginationMetadataDto;
}
