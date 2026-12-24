import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@repo/backend/errors';
import { MODERATOR_ROLES } from '../iam/constants/auth.constants';
import { PERMISSIONS } from '../iam/constants/permissions.constants';
import { Auth } from '../iam/decorators/auth.decorator';
import { CurrentUser } from '../iam/decorators/current-user.decorator';
import type { RequestUser } from '../iam/types/auth.types';
import { CreateLedgerTransactionDto } from './dto/request/create-ledger-transaction.dto';
import { ListLedgerTransactionsQueryDto } from './dto/request/list-ledger-transactions.dto';
import { RevertLedgerTransactionDto } from './dto/request/revert-ledger-transaction.dto';
import { UpdateLedgerMetadataDto } from './dto/request/update-ledger-metadata.dto';
import { LedgerAccountResponseDto } from './dto/response/ledger-account.dto';
import { LedgerTransactionResponseDto } from './dto/response/ledger-transaction.dto';
import { ListLedgerTransactionsResponseDto } from './dto/response/list-ledger-transactions.dto';
import { LedgerFacade } from './ledger.facade';
import { LedgerMapper } from './ledger.mapper';
import type { LedgerTransaction } from './ledger.types';

@ApiTags('ledger')
@ApiInternalServerErrorResponse({
  type: ErrorResponseDto,
  description: '`LEDGER_UNAVAILABLE`: Formance cannot be reached.',
})
@Controller('ledger')
export class LedgerController {
  constructor(private readonly ledger: LedgerFacade) {}

  @Get('transactions')
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.LEDGER_READ })
  @ApiOperation({ summary: 'List transactions, newest first' })
  @ApiOkResponse({ type: ListLedgerTransactionsResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Malformed filter, or a cursor of a list with other filters.',
  })
  async list(
    @Query() query: ListLedgerTransactionsQueryDto,
  ): Promise<ListLedgerTransactionsResponseDto> {
    const list = await this.ledger.listTransactions(
      LedgerMapper.toListQuery(query),
    );
    return LedgerMapper.toListDto(list);
  }

  @Get('transactions/:id')
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.LEDGER_READ })
  @ApiOperation({ summary: 'Get a transaction by id' })
  @ApiParam({ name: 'id', type: 'integer' })
  @ApiOkResponse({ type: LedgerTransactionResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown id.' })
  async getById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<LedgerTransactionResponseDto> {
    return LedgerMapper.toDto(await this.ledger.getTransaction(id));
  }

  @Get('accounts/:address')
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.LEDGER_READ })
  @ApiOperation({
    summary: 'Get the balances of an account',
    description: 'An account that was never used has zero balances.',
  })
  @ApiParam({ name: 'address', example: 'users:42:wallet' })
  @ApiOkResponse({ type: LedgerAccountResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Malformed address.',
  })
  async getAccount(
    @Param('address') address: string,
  ): Promise<LedgerAccountResponseDto> {
    return LedgerMapper.toAccountDto(await this.ledger.getAccount(address));
  }

  @Post('transactions')
  @Auth({
    roles: MODERATOR_ROLES,
    permissions: PERMISSIONS.LEDGER_CREATE_TRANSACTION,
  })
  @ApiOperation({
    summary: 'Record a transaction by hand',
    description: 'Only `world` can go below zero.',
  })
  @ApiCreatedResponse({ type: LedgerTransactionResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Malformed address, asset, amount or metadata.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      '`LEDGER_INSUFFICIENT_FUNDS`: a source does not hold enough. `LEDGER_REFERENCE_CONFLICT`: the reference was used with different data.',
  })
  async create(
    @Body()
    { reference, postings, metadata, reason }: CreateLedgerTransactionDto,
    @CurrentUser() user: RequestUser,
  ): Promise<LedgerTransactionResponseDto> {
    const [transaction] = (await this.ledger.createTransactions([
      { reference, postings, metadata, reason, created_by: user.id },
    ])) as [LedgerTransaction];
    return LedgerMapper.toDto(transaction);
  }

  @Post('transactions/:id/revert')
  @Auth({
    roles: MODERATOR_ROLES,
    permissions: PERMISSIONS.LEDGER_REVERT_TRANSACTION,
  })
  @ApiOperation({
    summary: 'Revert a whole transaction',
    description: 'Returns the new transaction that reverts it.',
  })
  @ApiParam({ name: 'id', type: 'integer' })
  @ApiCreatedResponse({ type: LedgerTransactionResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Blank reason, or malformed or reserved metadata.',
  })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown id.' })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      '`LEDGER_ALREADY_REVERTED`: it was reverted before. `LEDGER_INSUFFICIENT_FUNDS`: an account no longer holds the money, and `force` was not set.',
  })
  async revert(
    @Param('id', ParseIntPipe) id: number,
    @Body() { reason, force, metadata }: RevertLedgerTransactionDto,
    @CurrentUser() user: RequestUser,
  ): Promise<LedgerTransactionResponseDto> {
    const revert = await this.ledger.revertTransaction(id, {
      reason,
      force,
      metadata,
      created_by: user.id,
    });
    return LedgerMapper.toDto(revert);
  }

  @Patch('transactions/:id/metadata')
  @Auth({
    roles: MODERATOR_ROLES,
    permissions: PERMISSIONS.LEDGER_UPDATE_METADATA,
  })
  @ApiOperation({ summary: 'Add or change metadata of a transaction' })
  @ApiParam({ name: 'id', type: 'integer' })
  @ApiOkResponse({ type: LedgerTransactionResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Reserved or malformed key, or a value that is not a string.',
  })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown id.' })
  async updateMetadata(
    @Param('id', ParseIntPipe) id: number,
    @Body() { metadata }: UpdateLedgerMetadataDto,
  ): Promise<LedgerTransactionResponseDto> {
    return LedgerMapper.toDto(await this.ledger.updateMetadata(id, metadata));
  }
}
