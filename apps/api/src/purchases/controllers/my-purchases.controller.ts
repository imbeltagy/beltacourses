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
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@repo/backend/errors';
import { Role } from '../../iam/prisma/generated/enums';
import { CLIENT_ROLES } from '../../iam/constants/auth.constants';
import { Auth } from '../../iam/decorators/auth.decorator';
import { CurrentUser } from '../../iam/decorators/current-user.decorator';
import type { RequestUser } from '../../iam/types/auth.types';
import { CreateRefundRequestDto } from '../dto/request/create-refund-request.dto';
import { ListPurchasesQueryDto } from '../dto/request/list-purchases.dto';
import { ListMyPurchasesResponseDto } from '../dto/response/list-my-purchases.dto';
import { PendingPurchaseResponseDto } from '../dto/response/pending-purchase.dto';
import { PurchaseDetailsResponseDto } from '../dto/response/purchase-details.dto';
import { PurchaseResponseDto } from '../dto/response/purchase.dto';
import { RefundRequestResponseDto } from '../dto/response/refund-request.dto';
import { PurchaseMapper } from '../mappers/purchase.mapper';
import { RefundRequestMapper } from '../mappers/refund-request.mapper';
import { PurchasesService } from '../modules/purchase/purchases.service';
import { RefundsService } from '../modules/refunds/refunds.service';

/** What a person does with their own purchases. */
@ApiTags('my purchases')
@Controller()
export class MyPurchasesController {
  constructor(
    private readonly purchases: PurchasesService,
    private readonly refunds: RefundsService,
  ) {}

  @Post('courses/:courseId/purchase')
  @HttpCode(200)
  @Auth({ roles: CLIENT_ROLES })
  @ApiOperation({
    summary: 'Buy a course',
    description:
      'Gives the open pending purchase, or a new one that holds its price for 30 minutes. A free course is completed at once.',
  })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiOkResponse({ type: PurchaseResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`COURSE_NOT_FOUND`',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      '`COURSE_ALREADY_OWNED`: bought, or the caller can watch it anyway. `COURSE_NOT_FOR_SALE`: it is not published. `COURSE_STATUS_CONFLICT`: it is being changed, try again.',
  })
  async buy(
    @CurrentUser() user: RequestUser,
    @Param('courseId', ParseUUIDPipe) courseId: string,
  ): Promise<PurchaseResponseDto> {
    const purchase = await this.purchases.buy(user.id, courseId);
    return PurchaseMapper.toDto(purchase);
  }

  @Get('courses/:courseId/purchase')
  @Auth({
    roles: CLIENT_ROLES,
    ignore_email_confirmation: [Role.student, Role.teacher],
  })
  @ApiOperation({ summary: 'Get the pending purchase of a course, if any' })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiOkResponse({ type: PendingPurchaseResponseDto })
  async findPending(
    @CurrentUser() user: RequestUser,
    @Param('courseId', ParseUUIDPipe) courseId: string,
  ): Promise<PendingPurchaseResponseDto> {
    const purchase = await this.purchases.findPending(user.id, courseId);
    return PurchaseMapper.toPendingDto(purchase);
  }

  @Get('my-purchases')
  @Auth({ roles: CLIENT_ROLES })
  @ApiOperation({ summary: 'List the own purchases, newest first' })
  @ApiOkResponse({ type: ListMyPurchasesResponseDto })
  async list(
    @CurrentUser() user: RequestUser,
    @Query() query: ListPurchasesQueryDto,
  ): Promise<ListMyPurchasesResponseDto> {
    const page = await this.purchases.listOfStudent(user.id, query);
    return PurchaseMapper.toListDto(page);
  }

  @Get('my-purchases/:purchaseId')
  @Auth({ roles: CLIENT_ROLES })
  @ApiOperation({ summary: 'Get an own purchase with its refund requests' })
  @ApiParam({ name: 'purchaseId', format: 'uuid' })
  @ApiOkResponse({ type: PurchaseDetailsResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`PURCHASE_NOT_FOUND`',
  })
  async getById(
    @CurrentUser() user: RequestUser,
    @Param('purchaseId', ParseUUIDPipe) id: string,
  ): Promise<PurchaseDetailsResponseDto> {
    const purchase = await this.purchases.findDetails(user.id, id);
    return PurchaseMapper.toDetailsDto(purchase);
  }

  @Post('my-purchases/:purchaseId/complete')
  @HttpCode(200)
  @Auth({ roles: CLIENT_ROLES })
  @ApiOperation({
    summary: 'Complete a purchase without paying',
    description:
      'Stands in for the payment until T-011 removes it. Also for an expired purchase, at its own price.',
  })
  @ApiParam({ name: 'purchaseId', format: 'uuid' })
  @ApiOkResponse({ type: PurchaseResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`PURCHASE_NOT_FOUND`',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      '`PURCHASE_STATUS_CONFLICT`: it was refunded. `COURSE_ALREADY_OWNED`: another purchase of the course is completed.',
  })
  async complete(
    @CurrentUser() user: RequestUser,
    @Param('purchaseId', ParseUUIDPipe) id: string,
  ): Promise<PurchaseResponseDto> {
    const purchase = await this.purchases.complete(user.id, id);
    return PurchaseMapper.toDto(purchase);
  }

  @Post('my-purchases/:purchaseId/refund-requests')
  @Auth({ roles: CLIENT_ROLES })
  @ApiOperation({ summary: 'Ask for a refund' })
  @ApiParam({ name: 'purchaseId', format: 'uuid' })
  @ApiCreatedResponse({ type: RefundRequestResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`PURCHASE_NOT_FOUND`',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      '`REFUND_NOT_ALLOWED`: not completed, or free. `REFUND_ALREADY_REQUESTED`: one is waiting.',
  })
  async requestRefund(
    @CurrentUser() user: RequestUser,
    @Param('purchaseId', ParseUUIDPipe) id: string,
    @Body() dto: CreateRefundRequestDto,
  ): Promise<RefundRequestResponseDto> {
    const request = await this.refunds.create(user.id, id, dto.reason);
    return RefundRequestMapper.toDto(request);
  }
}
