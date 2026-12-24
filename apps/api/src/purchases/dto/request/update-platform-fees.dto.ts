import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, Max, Min, ValidateIf } from 'class-validator';
import {
  FEE_PERCENT_MAX,
  FEE_PERCENT_MIN,
} from '../../constants/platform-fees.constants';

export class UpdatePlatformFeesDto {
  @ApiPropertyOptional({
    type: 'integer',
    minimum: FEE_PERCENT_MIN,
    maximum: FEE_PERCENT_MAX,
    description: "For the courses of teachers. Left out, it doesn't change.",
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(FEE_PERCENT_MIN)
  @Max(FEE_PERCENT_MAX)
  teacher?: number;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: FEE_PERCENT_MIN,
    maximum: FEE_PERCENT_MAX,
    description: "For the courses of academies. Left out, it doesn't change.",
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(FEE_PERCENT_MIN)
  @Max(FEE_PERCENT_MAX)
  academy?: number;
}
