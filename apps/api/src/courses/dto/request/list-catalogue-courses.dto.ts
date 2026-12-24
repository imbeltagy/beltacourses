import { ApiPropertyOptional } from '@nestjs/swagger';
import { blankToUndefined, toOptionalNumber } from '@repo/backend/transforms';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { PRICE_MAX_CENTS } from '../../constants/courses.constants';
import { IsOptionalDay } from '../../../utils/day-range.util';
import { IsNotBefore } from '../../../utils/range.util';
import { ListCatalogueQueryDto } from './list-catalogue.dto';

export class ListCatalogueCoursesQueryDto extends ListCatalogueQueryDto {
  @ApiPropertyOptional({ type: 'integer', description: 'US cents.' })
  @IsOptional()
  @Transform(toOptionalNumber)
  @IsInt()
  @Min(0)
  @Max(PRICE_MAX_CENTS)
  price_min?: number;

  @ApiPropertyOptional({ type: 'integer', description: 'US cents.' })
  @IsOptional()
  @Transform(toOptionalNumber)
  @IsInt()
  @Min(0)
  @Max(PRICE_MAX_CENTS)
  @IsNotBefore('price_min')
  price_max?: number;

  @ApiPropertyOptional({ format: 'date', description: 'UTC.' })
  @IsOptionalDay()
  published_from?: string;

  @ApiPropertyOptional({ format: 'date', description: 'UTC, that day too.' })
  @IsOptionalDay()
  @IsNotBefore('published_from')
  published_to?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(blankToUndefined)
  @IsUUID()
  author_id?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(blankToUndefined)
  @IsUUID()
  academy_id?: string;
}
