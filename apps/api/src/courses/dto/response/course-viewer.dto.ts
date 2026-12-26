import { ApiProperty } from '@nestjs/swagger';
import { PurchaseStatus } from '../../../purchases/prisma/generated/enums';
import { Expose, Type } from 'class-transformer';
import type { PaidPurchase } from '../../../purchases/types/purchases.types';
import type { CourseViewer } from '../../types/learning.types';

export class ViewerPurchaseDto implements PaidPurchase {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ enum: PurchaseStatus, enumName: 'PurchaseStatus' })
  @Expose()
  status: PurchaseStatus;

  @ApiProperty({ nullable: true, type: String, format: 'date-time' })
  @Expose()
  completed_at: Date | null;
}

export class CourseViewerResponseDto implements CourseViewer {
  @ApiProperty()
  @Expose()
  saved: boolean;

  @ApiProperty()
  @Expose()
  owned: boolean;

  @ApiProperty({
    description: 'Owned, written by the caller, or of an academy they run.',
  })
  @Expose()
  can_watch: boolean;

  @ApiProperty({
    nullable: true,
    type: () => ViewerPurchaseDto,
    description: 'The last completed or refunded purchase of the caller.',
  })
  @Expose()
  @Type(() => ViewerPurchaseDto)
  purchase: ViewerPurchaseDto | null;
}
