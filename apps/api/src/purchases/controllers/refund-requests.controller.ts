import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { EmailLocaleParam, type EmailLocale } from '@repo/backend/email';
import { ErrorResponseDto } from '@repo/backend/errors';
import { MODERATOR_ROLES } from '../../iam/constants/auth.constants';
import { PERMISSIONS } from '../../iam/constants/permissions.constants';
import { Auth } from '../../iam/decorators/auth.decorator';
import { CurrentUser } from '../../iam/decorators/current-user.decorator';
import type { RequestUser } from '../../iam/types/auth.types';
import { ListRefundRequestsQueryDto } from '../dto/request/list-refund-requests.dto';
import { RejectRefundRequestDto } from '../dto/request/reject-refund-request.dto';
import { ListRefundRequestsResponseDto } from '../dto/response/list-refund-requests.dto';
import { RefundRequestDetailsResponseDto } from '../dto/response/refund-request-details.dto';
import { RefundRequestMapper } from '../mappers/refund-request.mapper';
import { RefundsService } from '../modules/refunds/refunds.service';

const NOT_FOUND = '`REFUND_REQUEST_NOT_FOUND`';
const DECIDED = '`REFUND_ALREADY_DECIDED`: someone else was first.';

@ApiTags('refund requests')
@Controller('refund-requests')
export class RefundRequestsController {
  constructor(private readonly refunds: RefundsService) {}

  @Get()
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.REFUNDS_READ })
  @ApiOperation({ summary: 'List the refund requests (admins only)' })
  @ApiOkResponse({ type: ListRefundRequestsResponseDto })
  async list(
    @Query() query: ListRefundRequestsQueryDto,
  ): Promise<ListRefundRequestsResponseDto> {
    const page = await this.refunds.list(query);
    return RefundRequestMapper.toListDto(page);
  }

  @Get(':requestId')
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.REFUNDS_READ })
  @ApiOperation({ summary: 'Get what a decision needs (admins only)' })
  @ApiParam({ name: 'requestId', format: 'uuid' })
  @ApiOkResponse({ type: RefundRequestDetailsResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: NOT_FOUND })
  async getById(
    @Param('requestId', ParseUUIDPipe) id: string,
  ): Promise<RefundRequestDetailsResponseDto> {
    const request = await this.refunds.findDetails(id);
    return RefundRequestMapper.toDetailsDto(request);
  }

  @Post(':requestId/approve')
  @HttpCode(204)
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.REFUNDS_DECIDE })
  @ApiOperation({
    summary: 'Approve a refund (admins only)',
    description:
      'The purchase becomes refunded and the course is taken away. No money moves yet.',
  })
  @ApiParam({ name: 'requestId', format: 'uuid' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: NOT_FOUND })
  @ApiConflictResponse({ type: ErrorResponseDto, description: DECIDED })
  approve(
    @CurrentUser() user: RequestUser,
    @Param('requestId', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.refunds.approve(id, user.id);
  }

  @Post(':requestId/reject')
  @HttpCode(204)
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.REFUNDS_DECIDE })
  @ApiOperation({
    summary: 'Reject a refund (admins only)',
    description: 'The student gets the reason by email.',
  })
  @ApiHeader({
    name: 'Accept-Language',
    required: false,
    description: 'Language of the email: `en` or `ar`.',
  })
  @ApiParam({ name: 'requestId', format: 'uuid' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: NOT_FOUND })
  @ApiConflictResponse({ type: ErrorResponseDto, description: DECIDED })
  reject(
    @CurrentUser() user: RequestUser,
    @Param('requestId', ParseUUIDPipe) id: string,
    @Body() dto: RejectRefundRequestDto,
    @EmailLocaleParam() locale: EmailLocale,
  ): Promise<void> {
    return this.refunds.reject(id, user.id, dto.reason, locale);
  }
}
