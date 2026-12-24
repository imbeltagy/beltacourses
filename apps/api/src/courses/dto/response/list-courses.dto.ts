import { ApiProperty } from '@nestjs/swagger';
import {
  ListResponseDto,
  PaginationMetadataDto,
} from '@repo/backend/pagination';
import { Expose, Type } from 'class-transformer';
import { CourseResponseDto } from './course.dto';

export class ListCoursesResponseDto implements ListResponseDto<CourseResponseDto> {
  @ApiProperty({ type: [CourseResponseDto] })
  @Expose()
  @Type(() => CourseResponseDto)
  data: CourseResponseDto[];

  @ApiProperty({ type: PaginationMetadataDto })
  @Expose()
  @Type(() => PaginationMetadataDto)
  meta: PaginationMetadataDto;
}
