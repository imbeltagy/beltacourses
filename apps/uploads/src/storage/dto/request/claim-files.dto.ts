import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  ClaimPurpose,
  ClaimRequest,
} from '@repo/backend/uploads-contract';
import {
  IsArray,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
} from 'class-validator';

const PURPOSES: ClaimPurpose[] = ['avatar', 'logo', 'course'];
const TYPES: ClaimRequest['type'][] = ['image', 'video'];

export class ClaimFilesDto implements ClaimRequest {
  @ApiProperty({ description: 'The user who saves, and uploaded the files.' })
  @IsString()
  user_id: string;

  @ApiProperty({ enum: PURPOSES })
  @IsIn(PURPOSES)
  purpose: ClaimPurpose;

  @ApiProperty({ enum: TYPES })
  @IsIn(TYPES)
  type: ClaimRequest['type'];

  @ApiProperty({
    format: 'date-time',
    description: 'A release with the same time undoes this claim only.',
  })
  @IsISO8601()
  at: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  ids?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  urls?: string[];
}
