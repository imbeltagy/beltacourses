import { ApiProperty } from '@nestjs/swagger';
import {
  PaginationMetadataDto,
  type ListResponseDto,
} from '@repo/backend/pagination';
import { Expose, Type } from 'class-transformer';
import { OwnedCourseResponseDto } from './owned-course.dto';

export class ListMyCoursesResponseDto implements ListResponseDto<OwnedCourseResponseDto> {
  @ApiProperty({ type: [OwnedCourseResponseDto] })
  @Expose()
  @Type(() => OwnedCourseResponseDto)
  data: OwnedCourseResponseDto[];

  @ApiProperty({ type: () => PaginationMetadataDto })
  @Expose()
  @Type(() => PaginationMetadataDto)
  meta: PaginationMetadataDto;
}
