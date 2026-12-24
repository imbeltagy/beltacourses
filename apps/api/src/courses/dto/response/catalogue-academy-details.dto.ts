import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { CatalogueAcademyResponseDto } from './catalogue-academy.dto';
import { CatalogueProfileDto } from './catalogue-teacher.dto';

export class CatalogueAcademyDetailsResponseDto extends CatalogueAcademyResponseDto {
  @ApiProperty({
    type: [CatalogueProfileDto],
    description: 'Members with a published course there, by name.',
  })
  @Expose()
  @Type(() => CatalogueProfileDto)
  teachers: CatalogueProfileDto[];
}
