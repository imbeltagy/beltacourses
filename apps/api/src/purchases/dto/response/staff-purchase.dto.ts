import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MyPurchaseResponseDto } from './my-purchase.dto';

export class StudentRefDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({
    nullable: true,
    type: String,
    description: '`null` when the account was deleted.',
  })
  @Expose()
  name: string | null;
}

export class StaffPurchaseResponseDto extends MyPurchaseResponseDto {
  @ApiProperty({ type: () => StudentRefDto })
  @Expose()
  @Type(() => StudentRefDto)
  student: StudentRefDto;

  @ApiProperty({ type: 'integer' })
  @Expose()
  platform_fee_percent: number;

  @ApiProperty({ nullable: true, type: 'integer' })
  @Expose()
  teacher_share_percent: number | null;

  @ApiProperty({ type: 'integer', description: 'US cents.' })
  @Expose()
  platform_cents: number;

  @ApiProperty({ type: 'integer', description: 'US cents.' })
  @Expose()
  teacher_cents: number;

  @ApiProperty({ type: 'integer', description: 'US cents.' })
  @Expose()
  academy_cents: number;

  @ApiProperty({ nullable: true, type: String, format: 'uuid' })
  @Expose()
  author_id: string | null;

  @ApiProperty({ nullable: true, type: String, format: 'uuid' })
  @Expose()
  academy_id: string | null;
}
