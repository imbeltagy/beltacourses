import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsUUID, ValidateNested } from 'class-validator';

class ModuleOrderDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  id: string;

  @ApiProperty({
    type: [String],
    format: 'uuid',
    description: 'A lecture may come from another module of the course.',
  })
  @IsArray()
  @IsUUID(undefined, { each: true })
  lecture_ids: string[];
}

export class ReorderCourseDto {
  @ApiProperty({
    type: [ModuleOrderDto],
    description: 'Every module and every lecture of the course, in order.',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ModuleOrderDto)
  modules: ModuleOrderDto[];
}
