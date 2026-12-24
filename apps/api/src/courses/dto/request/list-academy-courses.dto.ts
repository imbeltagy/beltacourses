import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@repo/backend/pagination';
import { toCleanText, trim } from '@repo/backend/transforms';
import { CourseStatus } from '@repo/db';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID } from 'class-validator';

export class ListAcademyCoursesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Matches the title, case-insensitive.' })
  @IsOptional()
  @Transform(toCleanText)
  @Transform(trim)
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: CourseStatus })
  @IsOptional()
  @IsIn(Object.values(CourseStatus))
  status?: CourseStatus;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Only courses this teacher wrote.',
  })
  @IsOptional()
  @IsUUID()
  author_id?: string;
}
