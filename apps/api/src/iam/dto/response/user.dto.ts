import { ApiProperty } from '@nestjs/swagger';
import { Gender, Role } from '../../prisma/generated/client';
import { Expose, Type } from 'class-transformer';
import {
  ExposeFileLink,
  FileLinkResponseDto,
} from '../../../storage/dto/response/file-link.dto';

export class UserResponseDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'student@beltacourses.com' })
  @Expose()
  email: string;

  @ApiProperty({ example: 'Jane Doe' })
  @Expose()
  name: string;

  @ApiProperty({ enum: Role })
  @Expose()
  role: Role;

  @ApiProperty()
  @Expose()
  confirmed: boolean;

  @ApiProperty({ nullable: true, type: String })
  @Expose()
  bio: string | null;

  @ApiProperty({ enum: Gender, nullable: true, type: String })
  @Expose()
  gender: Gender | null;

  @ApiProperty({ nullable: true, type: String, format: 'date' })
  @Expose()
  date_of_birth: Date | null;

  @ApiProperty({ nullable: true, type: () => FileLinkResponseDto })
  @ExposeFileLink('avatar')
  avatar: FileLinkResponseDto | null;

  @ApiProperty({
    nullable: true,
    type: () => UserGroupDto,
    description: 'Only an admin ever has one.',
  })
  @Expose()
  @Type(() => UserGroupDto)
  group: UserGroupDto | null;

  @ApiProperty({ format: 'date-time' })
  @Expose()
  created_at: Date;

  @ApiProperty({ format: 'date-time' })
  @Expose()
  updated_at: Date;
}

class UserGroupDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'Support' })
  @Expose()
  name: string;
}
