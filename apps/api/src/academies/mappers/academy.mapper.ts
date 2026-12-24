import type { Paginated } from '@repo/backend/pagination';
import { plainToInstance } from 'class-transformer';
import type {
  AcademyAccess,
  AcademyWithLogo,
} from '../../iam/access/access.types';
import { AcademyDetailsResponseDto } from '../dto/response/academy-details.dto';
import { AcademyResponseDto } from '../dto/response/academy.dto';
import { ListAcademiesResponseDto } from '../dto/response/list-academies.dto';

export class AcademyMapper {
  static toDto(academy: AcademyWithLogo): AcademyResponseDto {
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

  static toListDto(page: Paginated<AcademyWithLogo>): ListAcademiesResponseDto {
    return plainToInstance(ListAcademiesResponseDto, page, {
      excludeExtraneousValues: true,
    });
  }
}
