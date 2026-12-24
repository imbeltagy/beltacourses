import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import { EmailLocaleParam, type EmailLocale } from '@repo/backend/email';
import { ErrorResponseDto } from '@repo/backend/errors';
import type { AcademyAccess } from '../../iam/access/access.types';
import { PERMISSIONS } from '../../iam/constants/permissions.constants';
import { AccessResource } from '../../iam/decorators/access-resource.decorator';
import { Auth } from '../../iam/decorators/auth.decorator';
import { CurrentUser } from '../../iam/decorators/current-user.decorator';
import type { RequestUser } from '../../iam/types/auth.types';
import { AcademyInvitationMapper } from '../mappers/academy-invitation.mapper';
import { AcademyInvitationsService } from '../modules/invitations/academy-invitations.service';
import { ListAcademyInvitationsQueryDto } from '../dto/request/list-academy-invitations.dto';
import { SendAcademyInvitationDto } from '../dto/request/send-academy-invitation.dto';
import { AcademyInvitationResponseDto } from '../dto/response/academy-invitation.dto';
import { ListAcademyInvitationsResponseDto } from '../dto/response/list-academy-invitations.dto';
import { SendInvitationThrottlerGuard } from '../guards/send-invitation-throttler.guard';

@ApiTags('academy invitations')
@ApiParam({ name: 'academyId', format: 'uuid' })
@Controller('academies/:academyId/invitations')
export class AcademyInvitationsController {
  constructor(private readonly invitations: AcademyInvitationsService) {}

  @Get()
  @Auth({
    permissions: PERMISSIONS.ACADEMIES_READ_INVITATIONS,
    access: { academies: { param: 'academyId' } },
  })
  @ApiOperation({
    summary: 'List the invitations of an academy',
    description:
      'A moderator gets only the teacher invitations, whatever `role` says.',
  })
  @ApiOkResponse({ type: ListAcademyInvitationsResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Unknown academy.',
  })
  async list(
    @AccessResource('academies') access: AcademyAccess,
    @Query() query: ListAcademyInvitationsQueryDto,
  ): Promise<ListAcademyInvitationsResponseDto> {
    const result = await this.invitations.list(access, query);
    return AcademyInvitationMapper.toListDto(result);
  }

  @Post()
  @Auth({
    permissions: PERMISSIONS.ACADEMIES_SEND_INVITATION,
    access: { academies: { param: 'academyId' } },
  })
  @UseGuards(SendInvitationThrottlerGuard)
  @ApiOperation({
    summary: 'Invite someone to an academy by email',
    description:
      'Emails a link valid for 7 days. A moderator can invite only teachers.',
  })
  @ApiHeader({
    name: 'Accept-Language',
    required: false,
    description:
      'Language of the email, `en` or `ar`. Anything else gets `en`.',
  })
  @ApiCreatedResponse({ type: AcademyInvitationResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      '`VALIDATION_FAILED`, or `STAFF_CANNOT_JOIN_ACADEMY` (only an admin gets it).',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: '`FORBIDDEN`: also for a moderator inviting a moderator.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Unknown academy.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: '`ALREADY_ACADEMY_MEMBER` or `INVITATION_ALREADY_PENDING`.',
  })
  @ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description: 'More than 10 sent or resent in a minute.',
  })
  async send(
    @AccessResource('academies') access: AcademyAccess,
    @CurrentUser() user: RequestUser,
    @Body() dto: SendAcademyInvitationDto,
    @EmailLocaleParam() locale: EmailLocale,
  ): Promise<AcademyInvitationResponseDto> {
    const invitation = await this.invitations.send(
      access,
      user.id,
      dto,
      locale,
    );
    return AcademyInvitationMapper.toDto(invitation);
  }

  @Post(':invitationId/resend')
  @HttpCode(200)
  @Auth({
    permissions: PERMISSIONS.ACADEMIES_SEND_INVITATION,
    access: { academies: { param: 'academyId' } },
  })
  @UseGuards(SendInvitationThrottlerGuard)
  @ApiOperation({
    summary: 'Resend a pending or expired invitation',
    description:
      'Emails a new link valid for 7 days. The previous link stops working.',
  })
  @ApiHeader({
    name: 'Accept-Language',
    required: false,
    description:
      'Language of the email, `en` or `ar`. Anything else gets `en`.',
  })
  @ApiParam({ name: 'invitationId', format: 'uuid' })
  @ApiOkResponse({ type: AcademyInvitationResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: '`STAFF_CANNOT_JOIN_ACADEMY`: only an admin gets it.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description:
      '`ACADEMY_NOT_FOUND`, or `INVITATION_NOT_FOUND`: unknown, already answered or cancelled, or not visible to the caller.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: '`ALREADY_ACADEMY_MEMBER`: they joined meanwhile.',
  })
  @ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description: 'More than 10 sent or resent in a minute.',
  })
  async resend(
    @AccessResource('academies') access: AcademyAccess,
    @Param('invitationId', ParseUUIDPipe) invitationId: string,
    @EmailLocaleParam() locale: EmailLocale,
  ): Promise<AcademyInvitationResponseDto> {
    const invitation = await this.invitations.resend(
      access,
      invitationId,
      locale,
    );
    return AcademyInvitationMapper.toDto(invitation);
  }

  @Delete(':invitationId')
  @HttpCode(204)
  @Auth({
    permissions: PERMISSIONS.ACADEMIES_CANCEL_INVITATION,
    access: { academies: { param: 'academyId' } },
  })
  @ApiOperation({
    summary: 'Cancel a pending or expired invitation',
    description: 'Its link stops working.',
  })
  @ApiParam({ name: 'invitationId', format: 'uuid' })
  @ApiNoContentResponse({ description: 'The invitation is cancelled.' })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description:
      '`ACADEMY_NOT_FOUND`, or `INVITATION_NOT_FOUND`: unknown, already answered or cancelled, or not visible to the caller.',
  })
  cancel(
    @AccessResource('academies') access: AcademyAccess,
    @Param('invitationId', ParseUUIDPipe) invitationId: string,
  ): Promise<void> {
    return this.invitations.cancel(access, invitationId);
  }
}
