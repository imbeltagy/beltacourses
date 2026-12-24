import { plainToInstance } from 'class-transformer';
import type { Paginated } from '@repo/backend/pagination';
import { CurrentUserResponseDto } from '../dto/response/current-user.dto';
import { ListUsersResponseDto } from '../dto/response/list-users.dto';
import { UserDetailsResponseDto } from '../dto/response/user-details.dto';
import { UserResponseDto } from '../dto/response/user.dto';
import type { UserWithRelations } from '../types/auth.types';
import type { UserDetails } from '../types/user.types';

export class UserMapper {
  static toDto(user: UserWithRelations): UserResponseDto {
    return plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });
  }

  static toDetailsDto(user: UserDetails): UserDetailsResponseDto {
    return plainToInstance(
      UserDetailsResponseDto,
      { ...user, academies: UserMapper.academiesOf(user) },
      { excludeExtraneousValues: true },
    );
  }

  static toCurrentUserDto(
    user: UserDetails,
    permissions: readonly string[],
  ): CurrentUserResponseDto {
    return plainToInstance(
      CurrentUserResponseDto,
      { ...user, academies: UserMapper.academiesOf(user), permissions },
      { excludeExtraneousValues: true },
    );
  }

  static toListDto(page: Paginated<UserWithRelations>): ListUsersResponseDto {
    return plainToInstance(ListUsersResponseDto, page, {
      excludeExtraneousValues: true,
    });
  }

  private static academiesOf({ academy_memberships }: UserDetails) {
    return (
      academy_memberships?.map(({ academy, role }) => ({ ...academy, role })) ??
      null
    );
  }
}
