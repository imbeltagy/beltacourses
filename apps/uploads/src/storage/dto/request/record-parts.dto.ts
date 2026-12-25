import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsInt,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';
import { UPLOAD_PARTS_PER_REQUEST } from '../../storage.constants';

export class RecordedPartDto {
  @ApiProperty({ example: 1, description: 'Counted from 1.' })
  @IsInt()
  @Min(1)
  part_number: number;

  @ApiProperty({
    example: 'a63c90cc3684ad8b0a2176a6a8fe9005',
    description: 'The `ETag` header of the answer of S3, without the quotes.',
  })
  @Matches(/^[\w-]{1,128}$/)
  etag: string;
}

export class RecordPartsDto {
  @ApiProperty({ type: [RecordedPartDto], maxItems: UPLOAD_PARTS_PER_REQUEST })
  @ArrayNotEmpty()
  @ArrayMaxSize(UPLOAD_PARTS_PER_REQUEST)
  @ArrayUnique((part: RecordedPartDto) => part?.part_number)
  @ValidateNested({ each: true })
  @Type(() => RecordedPartDto)
  parts: RecordedPartDto[];
}
