import type { Academy } from '../prisma/generated/client';
import type { Paginated } from '@repo/backend/pagination';
import { plainToInstance } from 'class-transformer';
import type { AcademyAccess } from '../access/access.types';
import { AcademyDetailsResponseDto } from '../dto/response/academy-details.dto';
import { AcademyResponseDto } from '../dto/response/academy.dto';
import { ListAcademiesResponseDto } from '../dto/response/list-academies.dto';

export class AcademyMapper {
  static toDto(academy: Academy): AcademyResponseDto {
    return plainToInstance(AcademyResponseDto, academy, {
      excludeExtraneousValues: true,
    });
  }

  static toDetailsDto({
    academy,
    role,
  }: AcademyAccess): AcademyDetailsResponseDto {
    return plainToInstance(
      AcademyDetailsResponseDto,
      { ...academy, role },
      { excludeExtraneousValues: true },
    );
  }

  static toListDto(page: Paginated<Academy>): ListAcademiesResponseDto {
    return plainToInstance(ListAcademiesResponseDto, page, {
      excludeExtraneousValues: true,
    });
  }
}
