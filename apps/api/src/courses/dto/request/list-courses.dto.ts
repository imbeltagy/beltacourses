import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { ListAcademyCoursesQueryDto } from './list-academy-courses.dto';

export class ListCoursesQueryDto extends ListAcademyCoursesQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  academy_id?: string;
}
