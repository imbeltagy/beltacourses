import { ApiPropertyOptional } from '@nestjs/swagger';
import { blankToUndefined, toOptionalNumber } from '@repo/backend/transforms';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsISO8601,
  IsOptional,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { PRICE_MAX_CENTS } from '../../constants/courses.constants';
import { IsNotBefore } from '../../utils/range.util';
import { ListCatalogueQueryDto } from './list-catalogue.dto';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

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
  @IsOptional()
  @Transform(blankToUndefined)
  @Matches(DAY)
  @IsISO8601({ strict: true })
  published_from?: string;

  @ApiPropertyOptional({ format: 'date', description: 'UTC, that day too.' })
  @IsOptional()
  @Transform(blankToUndefined)
  @Matches(DAY)
  @IsISO8601({ strict: true })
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
