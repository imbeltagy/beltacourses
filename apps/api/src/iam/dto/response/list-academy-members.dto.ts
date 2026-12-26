import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ListResponseDto,
  PaginationMetadataDto,
} from '@repo/backend/pagination';
import { AcademyRole } from '../../prisma/generated/client';
import { Expose, Transform, Type } from 'class-transformer';
import {
  ExposeFileLink,
  FileLinkResponseDto,
} from '../../../storage/dto/response/file-link.dto';
import {
  MemberStatus,
  type AcademyMemberWithUser,
} from '../../types/academies.types';

/** The fields a teacher does not get. */
export const STAFF_GROUP = 'staff';

type Source = { obj: AcademyMemberWithUser };

class AcademyMemberUserDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'Jane Doe' })
  @Expose()
  name: string;

  @ApiProperty({ example: 'teacher@beltacourses.com' })
  @Expose()
  email: string;

  @ApiProperty({ nullable: true, type: () => FileLinkResponseDto })
  @ExposeFileLink('avatar')
  avatar: FileLinkResponseDto | null;
}

export class AcademyMemberResponseDto {
  @ApiProperty({ type: AcademyMemberUserDto })
  @Expose()
  @Type(() => AcademyMemberUserDto)
  user: AcademyMemberUserDto;

  @ApiProperty({ format: 'date-time' })
  @Expose()
  joined_at: Date;

  @ApiPropertyOptional({
    enum: AcademyRole,
    enumName: 'AcademyRole',
    description: 'Left out for a teacher.',
  })
  @Expose({ groups: [STAFF_GROUP] })
  role?: AcademyRole;

  @ApiPropertyOptional({
    enum: MemberStatus,
    description: 'Left out for a teacher.',
  })
  @Expose({ groups: [STAFF_GROUP] })
  @Transform(({ obj }: Source) =>
    obj.deleted_at ? MemberStatus.left : MemberStatus.active,
  )
  status?: MemberStatus;

  @ApiPropertyOptional({
    format: 'date-time',
    type: String,
    nullable: true,
    description: 'Left out for a teacher.',
  })
  @Expose({ groups: [STAFF_GROUP] })
  @Transform(({ obj }: Source) => obj.deleted_at)
  left_at?: Date | null;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    description:
      'The percent of a sale. `null` until set. A teacher gets it only on their own row.',
  })
  @Expose()
  profit_share?: number | null;
}

export class ListAcademyMembersResponseDto implements ListResponseDto<AcademyMemberResponseDto> {
  @ApiProperty({ type: [AcademyMemberResponseDto] })
  @Expose()
  @Type(() => AcademyMemberResponseDto)
  data: AcademyMemberResponseDto[];

  @ApiProperty({ type: PaginationMetadataDto })
  @Expose()
  @Type(() => PaginationMetadataDto)
  meta: PaginationMetadataDto;
}
