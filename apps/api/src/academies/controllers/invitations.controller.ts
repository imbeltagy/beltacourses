import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ErrorResponseDto } from '@repo/backend/errors';
import { Auth } from '../../iam/decorators/auth.decorator';
import { CurrentUser } from '../../iam/decorators/current-user.decorator';
import type { RequestUser } from '../../iam/types/auth.types';
import { ANSWER_INVITATION_THROTTLE } from '../constants/academies.constants';
import { AcademyInvitationMapper } from '../mappers/academy-invitation.mapper';
import { InvitationTokenDto } from '../dto/request/invitation-token.dto';
import { InvitationLookupResponseDto } from '../dto/response/invitation-lookup.dto';
import { InvitationAnswersService } from '../modules/invitations/invitation-answers.service';

@ApiTags('invitations')
@ApiTooManyRequestsResponse({
  type: ErrorResponseDto,
  description: 'Too many attempts.',
})
@Throttle(ANSWER_INVITATION_THROTTLE)
@Controller('invitations')
export class InvitationsController {
  constructor(private readonly answers: InvitationAnswersService) {}

  @Post('lookup')
  @HttpCode(200)
  @Auth({ public: true })
  @ApiOperation({ summary: 'Read an invitation with the token from its link' })
  @ApiOkResponse({ type: InvitationLookupResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      '`INVALID_INVITATION_TOKEN` (unknown, expired, answered, cancelled or replaced) or `VALIDATION_FAILED`.',
  })
  async lookup(
    @Body() dto: InvitationTokenDto,
  ): Promise<InvitationLookupResponseDto> {
    const invitation = await this.answers.lookup(dto.token);
    return AcademyInvitationMapper.toLookupDto(invitation);
  }

  @Post('accept')
  @HttpCode(204)
  @Auth({ public: false, ignore_email_confirmation: true })
  @ApiOperation({
    summary: 'Accept an invitation as the invited account',
    description:
      'Joins the academy with the invited role and confirms the email of the caller. Refresh the tokens afterwards.',
  })
  @ApiNoContentResponse({ description: 'The caller joined the academy.' })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      '`INVALID_INVITATION_TOKEN`, `STAFF_CANNOT_JOIN_ACADEMY` or `VALIDATION_FAILED`.',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: '`INVITATION_FOR_ANOTHER_ACCOUNT`.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description:
      '`USER_NOT_FOUND`: the account was deleted at the same moment.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      '`ALREADY_ACADEMY_MEMBER`: the caller keeps their current role.',
  })
  accept(
    @CurrentUser() user: RequestUser,
    @Body() dto: InvitationTokenDto,
  ): Promise<void> {
    return this.answers.accept(user, dto.token);
  }

  @Post('decline')
  @HttpCode(204)
  @Auth({ public: false, ignore_email_confirmation: true })
  @ApiOperation({ summary: 'Decline an invitation as the invited account' })
  @ApiNoContentResponse({ description: 'The invitation is declined.' })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: '`INVALID_INVITATION_TOKEN` or `VALIDATION_FAILED`.',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: '`INVITATION_FOR_ANOTHER_ACCOUNT`.',
  })
  decline(
    @CurrentUser() user: RequestUser,
    @Body() dto: InvitationTokenDto,
  ): Promise<void> {
    return this.answers.decline(user, dto.token);
  }
}
