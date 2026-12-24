import { plainToInstance } from 'class-transformer';
import type { Paginated } from '@repo/backend/pagination';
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
    const academies =
      user.academy_memberships?.map(({ academy, role }) => ({
        ...academy,
        role,
      })) ?? null;

    return plainToInstance(
      UserDetailsResponseDto,
      { ...user, academies },
      { excludeExtraneousValues: true },
    );
  }

  static toListDto(page: Paginated<UserWithRelations>): ListUsersResponseDto {
    return plainToInstance(ListUsersResponseDto, page, {
      excludeExtraneousValues: true,
    });
  }
}
