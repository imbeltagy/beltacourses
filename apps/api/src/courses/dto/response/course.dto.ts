import { ApiProperty } from '@nestjs/swagger';
import { CourseStatus } from '../../prisma/generated/client';
import { Expose, Transform, Type } from 'class-transformer';
import { FileLinkResponseDto } from '../../../storage/dto/response/file-link.dto';
import type { CourseWithNames } from '../../types/courses.types';

export class NamedRefDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({
    nullable: true,
    type: String,
    example: 'Jane Doe',
    description: '`null` when it was deleted.',
  })
  @Expose()
  name: string | null;
}

export class CourseResponseDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'Algebra from zero' })
  @Expose()
  title: string;

  @ApiProperty()
  @Expose()
  description: string;

  @ApiProperty({ type: () => FileLinkResponseDto })
  @Expose()
  @Transform(({ obj }: { obj: CourseWithNames }) => ({
    id: obj.thumbnail_id,
    url: obj.thumbnail_url,
  }))
  thumbnail: FileLinkResponseDto;

  @ApiProperty({
    nullable: true,
    type: 'integer',
    description: 'US cents. `null` until it is set.',
  })
  @Expose()
  price_cents: number | null;

  @ApiProperty({ enum: CourseStatus, enumName: 'CourseStatus' })
  @Expose()
  status: CourseStatus;

  @ApiProperty({
    nullable: true,
    type: () => NamedRefDto,
    description: "`null` for a course made by an academy's staff.",
  })
  @Expose()
  @Type(() => NamedRefDto)
  author: NamedRefDto | null;

  @ApiProperty({
    nullable: true,
    type: () => NamedRefDto,
    description: "`null` for a teacher's own course.",
  })
  @Expose()
  @Type(() => NamedRefDto)
  academy: NamedRefDto | null;

  @ApiProperty({ format: 'date-time' })
  @Expose()
  created_at: Date;

  @ApiProperty({ format: 'date-time' })
  @Expose()
  updated_at: Date;
}
