import { ApiPropertyOptional } from '@nestjs/swagger';
import { blankToUndefined } from '@repo/backend/transforms';
import { Transform } from 'class-transformer';
import { IsOptional, IsUUID } from 'class-validator';
import { ListAcademyCoursesQueryDto } from './list-academy-courses.dto';

export class ListCoursesQueryDto extends ListAcademyCoursesQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(blankToUndefined)
  @IsUUID()
  academy_id?: string;
}
