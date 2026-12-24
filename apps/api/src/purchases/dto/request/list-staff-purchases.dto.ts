import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptionalDay } from '../../../utils/day-range.util';
import { IsNotBefore } from '../../../utils/range.util';
import { ListPurchasesQueryDto } from './list-purchases.dto';

export class ListStaffPurchasesQueryDto extends ListPurchasesQueryDto {
  @ApiPropertyOptional({ format: 'date', description: 'UTC.' })
  @IsOptionalDay()
  created_from?: string;

  @ApiPropertyOptional({ format: 'date', description: 'UTC, that day too.' })
  @IsOptionalDay()
  @IsNotBefore('created_from')
  created_to?: string;
}
