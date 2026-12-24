import { ApiProperty } from '@nestjs/swagger';
import {
  ListResponseDto,
  PaginationMetadataDto,
} from '@repo/backend/pagination';
import { Expose, Type } from 'class-transformer';
import { ListedCourseResponseDto } from './listed-course.dto';

export class ListCoursesResponseDto implements ListResponseDto<ListedCourseResponseDto> {
  @ApiProperty({ type: [ListedCourseResponseDto] })
  @Expose()
  @Type(() => ListedCourseResponseDto)
  data: ListedCourseResponseDto[];

  @ApiProperty({ type: PaginationMetadataDto })
  @Expose()
  @Type(() => PaginationMetadataDto)
  meta: PaginationMetadataDto;
}
