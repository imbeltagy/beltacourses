import type { Paginated } from '@repo/backend/pagination';
import type { RefundRequest } from '@repo/db';
import { plainToInstance } from 'class-transformer';
import { ListRefundRequestsResponseDto } from '../dto/response/list-refund-requests.dto';
import { RefundRequestDetailsResponseDto } from '../dto/response/refund-request-details.dto';
import { RefundRequestResponseDto } from '../dto/response/refund-request.dto';
import type {
  ListedRefundRequest,
  RefundRequestDetails,
} from '../modules/refunds/refunds.service';

const OPTIONS = { excludeExtraneousValues: true };

export class RefundRequestMapper {
  static toDto(request: RefundRequest): RefundRequestResponseDto {
    return plainToInstance(RefundRequestResponseDto, request, OPTIONS);
  }

  static toListDto(
    page: Paginated<ListedRefundRequest>,
  ): ListRefundRequestsResponseDto {
    return plainToInstance(ListRefundRequestsResponseDto, page, OPTIONS);
  }

  static toDetailsDto(
    request: RefundRequestDetails,
  ): RefundRequestDetailsResponseDto {
    // The student is part of the request here, not of its purchase.
    const { purchase, student } = request;
    return plainToInstance(
      RefundRequestDetailsResponseDto,
      { ...request, purchase: { ...purchase, student } },
      OPTIONS,
    );
  }
}
