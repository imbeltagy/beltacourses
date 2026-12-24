import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class LectureResponseDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ format: 'uuid' })
  @Expose()
  course_id: string;

  @ApiProperty({ format: 'uuid' })
  @Expose()
  module_id: string;

  @ApiProperty({ example: 'Linear equations' })
  @Expose()
  title: string;

  @ApiProperty({ nullable: true, type: String })
  @Expose()
  description: string | null;

  @ApiProperty({ description: 'Markdown. Empty when there is none.' })
  @Expose()
  content: string;

  @ApiProperty({ nullable: true, type: String, format: 'uuid' })
  @Expose()
  video_id: string | null;

  @ApiProperty()
  @Expose()
  is_demo: boolean;

  @ApiProperty({ format: 'date-time' })
  @Expose()
  created_at: Date;

  @ApiProperty({ format: 'date-time' })
  @Expose()
  updated_at: Date;
}
