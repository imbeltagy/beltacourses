import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@repo/backend/pagination';
import { blankToUndefined, toCleanText, trim } from '@repo/backend/transforms';
import { CourseStatus } from '../../prisma/generated/client';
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
  @Transform(blankToUndefined)
  @IsIn(Object.values(CourseStatus))
  status?: CourseStatus;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Only courses this teacher wrote.',
  })
  @IsOptional()
  @Transform(blankToUndefined)
  @IsUUID()
  author_id?: string;
}
