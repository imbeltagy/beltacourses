import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsObject, IsUUID, ValidateNested } from 'class-validator';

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
  // Without it an array in the list passes as a module.
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => ModuleOrderDto)
  modules: ModuleOrderDto[];
}
