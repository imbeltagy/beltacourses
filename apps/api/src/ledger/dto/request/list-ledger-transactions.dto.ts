import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsDate,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  METADATA_FILTER_PATTERN,
} from '../../ledger.constants';

/** Paged with cursors, not with the shared `PaginationQueryDto`. */
export class ListLedgerTransactionsQueryDto {
  @ApiPropertyOptional({
    description: 'Transactions that enter or leave this account.',
    example: 'users:42:wallet',
  })
  @IsOptional()
  @IsString()
  account?: string;

  @ApiPropertyOptional({ example: 'BC-10495' })
  @IsOptional()
  @IsString()
  reference?: string;

  @ApiPropertyOptional({
    type: [String],
    description:
      '`key:value`. Repeat it for more keys, which must all match. The same key twice is refused.',
    example: ['type:sale'],
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => [value].flat())
  @IsArray()
  @ArrayUnique((pair: string) => pair.split(':')[0], {
    message: 'metadata must not repeat a key',
  })
  @Matches(METADATA_FILTER_PATTERN, {
    each: true,
    message: 'metadata must look like key:value',
  })
  metadata?: string[];

  @ApiPropertyOptional({ format: 'date-time', description: 'Inclusive.' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  from?: Date;

  @ApiPropertyOptional({ format: 'date-time', description: 'Exclusive.' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  to?: Date;

  @ApiPropertyOptional({
    default: DEFAULT_PAGE_SIZE,
    minimum: 1,
    maximum: MAX_PAGE_SIZE,
    description: 'Ignored with a `cursor`, which keeps the first page size.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  page_size: number = DEFAULT_PAGE_SIZE;

  @ApiPropertyOptional({
    description:
      '`next` or `previous` of another page. Send the same filters with it, or it is refused.',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  cursor?: string;
}
