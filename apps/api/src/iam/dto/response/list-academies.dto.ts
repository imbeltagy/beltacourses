import { ApiProperty } from '@nestjs/swagger';
import {
  ListResponseDto,
  PaginationMetadataDto,
} from '@repo/backend/pagination';
import { Expose, Type } from 'class-transformer';
import { AcademyResponseDto } from './academy.dto';

export class ListAcademiesResponseDto implements ListResponseDto<AcademyResponseDto> {
  @ApiProperty({ type: [AcademyResponseDto] })
  @Expose()
  @Type(() => AcademyResponseDto)
  data: AcademyResponseDto[];

  @ApiProperty({ type: PaginationMetadataDto })
  @Expose()
  @Type(() => PaginationMetadataDto)
  meta: PaginationMetadataDto;
}
