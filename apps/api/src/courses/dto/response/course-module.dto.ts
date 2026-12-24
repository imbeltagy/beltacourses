import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class CourseModuleResponseDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'Equations' })
  @Expose()
  title: string;

  @ApiProperty({ nullable: true, type: String })
  @Expose()
  description: string | null;
}
