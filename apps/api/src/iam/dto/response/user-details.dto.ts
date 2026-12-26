import { ApiProperty } from '@nestjs/swagger';
import { AcademyRole } from '../../prisma/generated/client';
import { Expose, Type } from 'class-transformer';
import {
  ExposeFileLink,
  FileLinkResponseDto,
} from '../../../storage/dto/response/file-link.dto';
import { UserResponseDto } from './user.dto';

class UserAcademyDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'Belta Academy' })
  @Expose()
  name: string;

  @ApiProperty({ nullable: true, type: () => FileLinkResponseDto })
  @ExposeFileLink('logo')
  logo: FileLinkResponseDto | null;

  @ApiProperty({
    enum: AcademyRole,
    enumName: 'AcademyRole',
    description: "The user's role in this academy.",
  })
  @Expose()
  role: AcademyRole;
}

export class UserDetailsResponseDto extends UserResponseDto {
  @ApiProperty({
    type: [UserAcademyDto],
    nullable: true,
    description:
      'The academies the user currently belongs to. `null` when the caller is an admin without `academies:read`.',
  })
  @Expose()
  @Type(() => UserAcademyDto)
  academies: UserAcademyDto[] | null;
}
