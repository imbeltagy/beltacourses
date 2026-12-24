import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '@repo/backend/pagination';
import { toCleanText, trim } from '@repo/backend/transforms';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { TITLE_MAX_LENGTH } from '../../constants/courses.constants';

export class ListCatalogueQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Case-insensitive.',
    maxLength: TITLE_MAX_LENGTH,
  })
  @IsOptional()
  @Transform(toCleanText)
  @Transform(trim)
  @IsString()
  @MaxLength(TITLE_MAX_LENGTH)
  search?: string;
}
