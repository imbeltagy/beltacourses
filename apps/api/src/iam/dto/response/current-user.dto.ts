import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import {
  ALL_PERMISSIONS,
  PERMISSIONS,
} from '../../constants/permissions.constants';
import { UserDetailsResponseDto } from './user-details.dto';

export class CurrentUserResponseDto extends UserDetailsResponseDto {
  @ApiProperty({
    enum: ALL_PERMISSIONS,
    isArray: true,
    example: [PERMISSIONS.ACADEMIES_READ],
    description:
      "What an admin's group holds, as their session has it. Empty for a client, and for a super admin, who may do everything.",
  })
  @Expose()
  permissions: string[];
}
