import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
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
import type { AcademyAccess } from '../../iam/access/access.types';
import {
  MEMBER_PERMISSIONS,
  PERMISSIONS,
} from '../../iam/constants/permissions.constants';
import { AccessResource } from '../../iam/decorators/access-resource.decorator';
import { Auth } from '../../iam/decorators/auth.decorator';
import { CurrentUser } from '../../iam/decorators/current-user.decorator';
import type { RequestUser } from '../../iam/types/auth.types';
import { AcademyMemberMapper } from '../mappers/academy-member.mapper';
import { AcademyMembersService } from '../modules/members/academy-members.service';
import { ListAcademyMembersQueryDto } from '../dto/request/list-academy-members.dto';
import { ListAcademyMembersResponseDto } from '../dto/response/list-academy-members.dto';

@ApiTags('academy members')
@ApiParam({ name: 'academyId', format: 'uuid' })
@Controller('academies/:academyId/members')
export class AcademyMembersController {
  constructor(private readonly members: AcademyMembersService) {}

  @Get()
  @Auth({
    permissions: PERMISSIONS.ACADEMIES_READ_MEMBERS,
    access: { academies: { param: 'academyId' } },
  })
  @ApiOperation({
    summary: 'List the members of an academy',
    description:
      'A teacher gets only the active teachers, whatever `role` and `status` say, without their role, status or leaving date.',
  })
  @ApiOkResponse({ type: ListAcademyMembersResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Unknown academy.',
  })
  async list(
    @AccessResource('academies') access: AcademyAccess,
    @Query() query: ListAcademyMembersQueryDto,
  ): Promise<ListAcademyMembersResponseDto> {
    const result = await this.members.list(access, query);
    return AcademyMemberMapper.toListDto(result, access.role);
  }

  // Declared before `:userId`, which would match `me` too.
  @Delete('me')
  @HttpCode(204)
  @Auth({
    permissions: MEMBER_PERMISSIONS.ACADEMIES_LEAVE,
    access: { academies: { param: 'academyId' } },
  })
  @ApiOperation({
    summary: 'Leave an academy',
    description:
      'For its moderators and teachers; the owner cannot leave. Emails the caller.',
  })
  @ApiHeader({
    name: 'Accept-Language',
    required: false,
    description:
      'Language of the email, `en` or `ar`. Anything else gets `en`.',
  })
  @ApiNoContentResponse({ description: 'The membership ended.' })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description:
      '`ACADEMY_NOT_FOUND`, or `ACADEMY_MEMBER_NOT_FOUND`: the membership has just ended.',
  })
  leave(
    @AccessResource('academies') access: AcademyAccess,
    @CurrentUser() user: RequestUser,
    @EmailLocaleParam() locale: EmailLocale,
  ): Promise<void> {
    return this.members.leave(access, user.id, locale);
  }

  @Delete(':userId')
  @HttpCode(204)
  @Auth({
    permissions: PERMISSIONS.ACADEMIES_REMOVE_MEMBER,
    access: { academies: { param: 'academyId' } },
  })
  @ApiOperation({
    summary: 'Remove a member from an academy',
    description:
      'A moderator can remove only teachers. Emails the removed member.',
  })
  @ApiHeader({
    name: 'Accept-Language',
    required: false,
    description:
      'Language of the email, `en` or `ar`. Anything else gets `en`.',
  })
  @ApiParam({ name: 'userId', format: 'uuid' })
  @ApiNoContentResponse({ description: 'The membership ended.' })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description:
      '`ACADEMY_NOT_FOUND`, or `ACADEMY_MEMBER_NOT_FOUND`: not an active member.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: '`ACADEMY_OWNER_CANNOT_LEAVE`: the member is the owner.',
  })
  remove(
    @AccessResource('academies') access: AcademyAccess,
    @Param('userId', ParseUUIDPipe) userId: string,
    @EmailLocaleParam() locale: EmailLocale,
  ): Promise<void> {
    return this.members.remove(access, userId, locale);
  }
}
