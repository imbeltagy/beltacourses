import { ApiProperty } from '@nestjs/swagger';
import { ValidateBy } from 'class-validator';
import {
  PAID_PRICE_MIN_CENTS,
  PRICE_MAX_CENTS,
} from '../../constants/courses.constants';
import { isPriceCents } from '../../utils/price.util';

export class SetCoursePriceDto {
  @ApiProperty({
    type: 'integer',
    example: 1999,
    maximum: PRICE_MAX_CENTS,
    description: `US cents: 0 for a free course, or at least ${PAID_PRICE_MIN_CENTS}.`,
  })
  @ValidateBy({
    name: 'isPriceCents',
    validator: {
      validate: isPriceCents,
      defaultMessage: () =>
        `price_cents must be 0, or a whole number from ${PAID_PRICE_MIN_CENTS} to ${PRICE_MAX_CENTS}`,
    },
  })
  price_cents: number;
}
