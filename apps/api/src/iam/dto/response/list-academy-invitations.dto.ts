import { ApiProperty } from '@nestjs/swagger';
import {
  ListResponseDto,
  PaginationMetadataDto,
} from '@repo/backend/pagination';
import { Expose, Type } from 'class-transformer';
import { AcademyInvitationResponseDto } from './academy-invitation.dto';

export class ListAcademyInvitationsResponseDto implements ListResponseDto<AcademyInvitationResponseDto> {
  @ApiProperty({ type: [AcademyInvitationResponseDto] })
  @Expose()
  @Type(() => AcademyInvitationResponseDto)
  data: AcademyInvitationResponseDto[];

  @ApiProperty({ type: PaginationMetadataDto })
  @Expose()
  @Type(() => PaginationMetadataDto)
  meta: PaginationMetadataDto;
}
