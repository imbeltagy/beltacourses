import type { Paginated } from '@repo/backend/pagination';
import type { RefundRequest } from '../prisma/generated/client';
import { plainToInstance } from 'class-transformer';
import { ListRefundRequestsResponseDto } from '../dto/response/list-refund-requests.dto';
import { RefundRequestDetailsResponseDto } from '../dto/response/refund-request-details.dto';
import { RefundRequestResponseDto } from '../dto/response/refund-request.dto';
import type {
  StaffRefundRequest,
  StaffRefundRequestDetails,
} from '../types/purchases.types';

const OPTIONS = { excludeExtraneousValues: true };

export class RefundRequestMapper {
  static toDto(request: RefundRequest): RefundRequestResponseDto {
    return plainToInstance(RefundRequestResponseDto, request, OPTIONS);
  }

  static toListDto(
    page: Paginated<StaffRefundRequest>,
  ): ListRefundRequestsResponseDto {
    return plainToInstance(ListRefundRequestsResponseDto, page, OPTIONS);
  }

  static toDetailsDto(
    request: StaffRefundRequestDetails,
  ): RefundRequestDetailsResponseDto {
    return plainToInstance(RefundRequestDetailsResponseDto, request, OPTIONS);
  }
}
