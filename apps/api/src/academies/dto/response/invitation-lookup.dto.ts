import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import {
  ExposeFileLink,
  FileLinkResponseDto,
} from '../../../storage/dto/response/file-link.dto';
import {
  INVITABLE_ROLES,
  type InvitableRole,
} from '../../constants/academies.constants';

class InvitingAcademyDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'Belta Academy' })
  @Expose()
  name: string;

  @ApiProperty({ nullable: true, type: () => FileLinkResponseDto })
  @ExposeFileLink('logo')
  logo: FileLinkResponseDto | null;
}

export class InvitationLookupResponseDto {
  @ApiProperty({ type: InvitingAcademyDto })
  @Expose()
  @Type(() => InvitingAcademyDto)
  academy: InvitingAcademyDto;

  @ApiProperty({
    example: 'teacher@beltacourses.com',
    description:
      'As the account spells it when there is one, so it can be used to log in. Otherwise in lowercase.',
  })
  @Expose()
  email: string;

  @ApiProperty({ enum: INVITABLE_ROLES })
  @Expose()
  role: InvitableRole;

  @ApiProperty({
    nullable: true,
    type: 'integer',
    description: "The proposed percent of a sale, for a teacher's invitation.",
  })
  @Expose()
  profit_share: number | null;

  @ApiProperty({ description: 'Whether the invited email has an account.' })
  @Expose()
  has_account: boolean;
}
