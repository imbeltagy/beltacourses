import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform, Type } from 'class-transformer';
import type {
  CourseDetails,
  CourseWithOutline,
} from '../../types/courses.types';
import { CatalogueCourseResponseDto } from './catalogue-course.dto';

type OutlineLecture = CourseWithOutline['modules'][number]['lectures'][number];

class CatalogueLectureDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'Linear equations' })
  @Expose()
  title: string;

  @ApiProperty({ description: 'Anyone may watch it.' })
  @Expose()
  is_demo: boolean;

  @ApiProperty()
  @Expose()
  @Transform(({ obj }: { obj: OutlineLecture }) => obj.video_id !== null)
  has_video: boolean;
}

class CatalogueModuleDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  title: string;

  @ApiProperty({ nullable: true, type: String })
  @Expose()
  description: string | null;

  @ApiProperty({ type: [CatalogueLectureDto], description: 'In order.' })
  @Expose()
  @Type(() => CatalogueLectureDto)
  lectures: CatalogueLectureDto[];
}

export class CatalogueCourseDetailsResponseDto extends CatalogueCourseResponseDto {
  @ApiProperty({ nullable: true, type: String, description: 'Markdown.' })
  @Expose()
  introduction: string | null;

  @ApiProperty({
    description: '`GET /courses/{courseId}/intro-video` signs it.',
  })
  @Expose()
  @Transform(({ obj }: { obj: CourseDetails }) => obj.intro_video_id !== null)
  has_intro_video: boolean;

  @ApiProperty({ type: [CatalogueModuleDto], description: 'In order.' })
  @Expose()
  @Type(() => CatalogueModuleDto)
  modules: CatalogueModuleDto[];
}
