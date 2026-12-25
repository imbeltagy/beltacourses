import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsInt,
  Min,
} from 'class-validator';
import { UPLOAD_PARTS_PER_REQUEST } from '../../storage.constants';

export class SignPartsDto {
  @ApiProperty({
    type: [Number],
    example: [1, 2, 3],
    maxItems: UPLOAD_PARTS_PER_REQUEST,
    description: 'Counted from 1.',
  })
  @ArrayNotEmpty()
  @ArrayMaxSize(UPLOAD_PARTS_PER_REQUEST)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  part_numbers: number[];
}
