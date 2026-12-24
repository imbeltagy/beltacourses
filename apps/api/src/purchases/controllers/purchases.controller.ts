import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@repo/backend/errors';
import { MODERATOR_ROLES } from '../../iam/constants/auth.constants';
import { PERMISSIONS } from '../../iam/constants/permissions.constants';
import { Auth } from '../../iam/decorators/auth.decorator';
import { ListStaffPurchasesQueryDto } from '../dto/request/list-staff-purchases.dto';
import { ListPurchasesResponseDto } from '../dto/response/list-purchases.dto';
import { StaffPurchaseDetailsResponseDto } from '../dto/response/staff-purchase-details.dto';
import { PurchaseMapper } from '../mappers/purchase.mapper';
import { PurchasesService } from '../modules/purchase/purchases.service';

@ApiTags('purchases')
@Controller('purchases')
export class PurchasesController {
  constructor(private readonly purchases: PurchasesService) {}

  @Get()
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.PURCHASES_READ })
  @ApiOperation({ summary: 'List every purchase, newest first (admins only)' })
  @ApiOkResponse({ type: ListPurchasesResponseDto })
  async list(
    @Query() query: ListStaffPurchasesQueryDto,
  ): Promise<ListPurchasesResponseDto> {
    const page = await this.purchases.list(query);
    return PurchaseMapper.toStaffListDto(page);
  }

  @Get(':purchaseId')
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.PURCHASES_READ })
  @ApiOperation({ summary: 'Get a purchase with its split (admins only)' })
  @ApiParam({ name: 'purchaseId', format: 'uuid' })
  @ApiOkResponse({ type: StaffPurchaseDetailsResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`PURCHASE_NOT_FOUND`',
  })
  async getById(
    @Param('purchaseId', ParseUUIDPipe) id: string,
  ): Promise<StaffPurchaseDetailsResponseDto> {
    const purchase = await this.purchases.findForStaff(id);
    return PurchaseMapper.toStaffDetailsDto(purchase);
  }
}
