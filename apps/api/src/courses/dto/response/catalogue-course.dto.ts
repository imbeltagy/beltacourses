import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform, Type } from 'class-transformer';
import { FileLinkResponseDto } from '../../../storage/dto/response/file-link.dto';
import type { PublicCourse } from '../../types/catalogue.types';
import { NamedRefDto } from './course.dto';

export class CatalogueCourseResponseDto {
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
  @Transform(({ obj }: { obj: PublicCourse }) => ({
    id: obj.thumbnail_id,
    url: obj.thumbnail_url,
  }))
  thumbnail: FileLinkResponseDto;

  @ApiProperty({ type: 'integer', description: 'US cents.' })
  @Expose()
  price_cents: number;

  @ApiProperty({ format: 'date-time' })
  @Expose()
  published_at: Date;

  @ApiProperty({ type: 'integer', example: 21 })
  @Expose()
  lecture_count: number;

  @ApiProperty({ description: 'At least one lecture is a demo.' })
  @Expose()
  has_free_demo: boolean;

  @ApiProperty({ nullable: true, type: () => NamedRefDto })
  @Expose()
  @Type(() => NamedRefDto)
  author: NamedRefDto | null;

  @ApiProperty({ nullable: true, type: () => NamedRefDto })
  @Expose()
  @Type(() => NamedRefDto)
  academy: NamedRefDto | null;
}
