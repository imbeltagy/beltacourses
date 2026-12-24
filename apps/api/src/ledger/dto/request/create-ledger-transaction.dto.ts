import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { ACCOUNT_ADDRESS_PATTERN, Asset } from '../../ledger.constants';
import type { LedgerMetadata, LedgerPosting } from '../../ledger.types';

export class LedgerPostingDto implements LedgerPosting {
  @ApiProperty({ example: 'world', pattern: ACCOUNT_ADDRESS_PATTERN.source })
  @IsString()
  source: string;

  @ApiProperty({
    example: 'users:42:wallet',
    pattern: ACCOUNT_ADDRESS_PATTERN.source,
  })
  @IsString()
  destination: string;

  @ApiProperty({ enum: Asset, example: Asset.USD })
  @IsEnum(Asset)
  asset: Asset;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: Number.MAX_SAFE_INTEGER,
    description: 'In the smallest unit: 1999 in `USD/2` is $19.99.',
    example: 1999,
  })
  @IsInt()
  amount: number;
}

export class CreateLedgerTransactionDto {
  @ApiProperty({
    maxLength: 255,
    description:
      'Unique id chosen by the caller. The same request sent again returns the first transaction.',
    example: 'BC-10495',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  reference: string;

  @ApiProperty({ type: [LedgerPostingDto] })
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => LedgerPostingDto)
  postings: LedgerPostingDto[];

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: { type: 'string' },
    description: 'String pairs with snake_case keys.',
    example: { type: 'adjustment' },
  })
  @IsOptional()
  @IsObject()
  metadata?: LedgerMetadata;

  @ApiProperty({ maxLength: 1000, example: 'Correct a missing deposit' })
  @IsString()
  @Matches(/\S/, { message: 'reason must not be blank' })
  @MaxLength(1000)
  reason: string;
}
