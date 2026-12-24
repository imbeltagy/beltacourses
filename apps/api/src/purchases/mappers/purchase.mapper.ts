import type { Paginated } from '@repo/backend/pagination';
import type { Purchase } from '@repo/db';
import { plainToInstance } from 'class-transformer';
import { ListMyPurchasesResponseDto } from '../dto/response/list-my-purchases.dto';
import { ListPurchasesResponseDto } from '../dto/response/list-purchases.dto';
import { PendingPurchaseResponseDto } from '../dto/response/pending-purchase.dto';
import { PurchaseDetailsResponseDto } from '../dto/response/purchase-details.dto';
import { PurchaseResponseDto } from '../dto/response/purchase.dto';
import { StaffPurchaseDetailsResponseDto } from '../dto/response/staff-purchase-details.dto';
import type {
  PurchaseWithRequests,
  WithStudent,
} from '../types/purchases.types';

const OPTIONS = { excludeExtraneousValues: true };

export class PurchaseMapper {
  static toDto(purchase: Purchase): PurchaseResponseDto {
    return plainToInstance(PurchaseResponseDto, purchase, OPTIONS);
  }

  static toPendingDto(purchase: Purchase | null): PendingPurchaseResponseDto {
    return plainToInstance(PendingPurchaseResponseDto, { purchase }, OPTIONS);
  }

  static toDetailsDto(
    purchase: PurchaseWithRequests,
  ): PurchaseDetailsResponseDto {
    return plainToInstance(PurchaseDetailsResponseDto, purchase, OPTIONS);
  }

  static toListDto(page: Paginated<Purchase>): ListMyPurchasesResponseDto {
    return plainToInstance(ListMyPurchasesResponseDto, page, OPTIONS);
  }

  static toStaffListDto(
    page: Paginated<WithStudent<Purchase>>,
  ): ListPurchasesResponseDto {
    return plainToInstance(ListPurchasesResponseDto, page, OPTIONS);
  }

  static toStaffDetailsDto(
    purchase: WithStudent<PurchaseWithRequests>,
  ): StaffPurchaseDetailsResponseDto {
    return plainToInstance(StaffPurchaseDetailsResponseDto, purchase, OPTIONS);
  }
}
