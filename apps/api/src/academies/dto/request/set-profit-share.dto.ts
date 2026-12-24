import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';
import {
  PROFIT_SHARE_MAX,
  PROFIT_SHARE_MIN,
} from '../../constants/academies.constants';

export class SetProfitShareDto {
  @ApiProperty({
    type: 'integer',
    minimum: PROFIT_SHARE_MIN,
    maximum: PROFIT_SHARE_MAX,
    description:
      "The teacher's percent of what is left of a sale after the platform fee.",
  })
  @IsInt()
  @Min(PROFIT_SHARE_MIN)
  @Max(PROFIT_SHARE_MAX)
  profit_share: number;
}
