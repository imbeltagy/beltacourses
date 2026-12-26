import { ApiProperty } from '@nestjs/swagger';
import { RefundRequestStatus } from '../../prisma/generated/client';
import { Expose, Transform, Type } from 'class-transformer';
import { NamedRefDto } from '../../../courses/dto/response/course.dto';
import { FileLinkResponseDto } from '../../../storage/dto/response/file-link.dto';
import type { PurchaseWithRequests } from '../../types/purchases.types';
import { PurchaseResponseDto } from './purchase.dto';

export class MyPurchaseResponseDto extends PurchaseResponseDto {
  @ApiProperty({
    nullable: true,
    type: () => FileLinkResponseDto,
    description: 'The thumbnail of the course now.',
  })
  @Expose()
  @Type(() => FileLinkResponseDto)
  thumbnail: FileLinkResponseDto | null;

  @ApiProperty({
    nullable: true,
    type: () => NamedRefDto,
    description: 'The teacher who sold it.',
  })
  @Expose()
  @Type(() => NamedRefDto)
  author: NamedRefDto | null;

  @ApiProperty({
    nullable: true,
    type: () => NamedRefDto,
    description: 'The academy that sold it.',
  })
  @Expose()
  @Type(() => NamedRefDto)
  academy: NamedRefDto | null;

  @ApiProperty({
    nullable: true,
    enum: RefundRequestStatus,
    enumName: 'RefundRequestStatus',
    description: 'Of the latest refund request.',
  })
  @Expose()
  @Transform(
    ({ obj }: { obj: PurchaseWithRequests }) =>
      obj.refund_requests[0]?.status ?? null,
  )
  refund_status: RefundRequestStatus | null;
}
