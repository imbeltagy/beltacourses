import { ErrorResponseDto } from '@repo/backend/errors';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiHeader,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { MODERATOR_ROLES } from '../constants/auth.constants';
import { PERMISSIONS } from '../constants/permissions.constants';
import { CurrentUser } from '../decorators/current-user.decorator';
import { Role } from '../prisma/generated/client';
import type { RequestUser } from '../types/auth.types';
import { EmailLocaleParam, type EmailLocale } from '@repo/backend/email';
import { Auth } from '../decorators/auth.decorator';
import { AssignUserGroupDto } from '../dto/request/assign-user-group.dto';
import { CreateUserDto } from '../dto/request/create-user.dto';
import { ListUsersQueryDto } from '../dto/request/list-users.dto';
import { UpdateUserDto } from '../dto/request/update-user.dto';
import { CurrentUserResponseDto } from '../dto/response/current-user.dto';
import { ListUsersResponseDto } from '../dto/response/list-users.dto';
import { UserDetailsResponseDto } from '../dto/response/user-details.dto';
import { UserResponseDto } from '../dto/response/user.dto';
import { IamFacade } from '../iam.facade';
import { UserMapper } from '../mappers/user.mapper';
import { UpdateMyProfileDto } from '../dto/request/update-my-profile.dto';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly iam: IamFacade) {}

  @Post()
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.USERS_CREATE })
  @ApiOperation({
    summary: 'Create a user',
    description:
      'The account starts with no password. Emails the new user a link to set one, valid for 6 hours, in the language of `Accept-Language`.',
  })
  @ApiHeader({
    name: 'Accept-Language',
    required: false,
    description:
      'Language of the email, `en` or `ar`. Anything else gets `en`.',
  })
  @ApiCreatedResponse({ type: UserResponseDto })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Email already in use.',
  })
  async create(
    @CurrentUser() caller: RequestUser,
    @Body() dto: CreateUserDto,
    @EmailLocaleParam() locale: EmailLocale,
  ): Promise<UserResponseDto> {
    const user = await this.iam.createUser(dto, caller.id, locale);
    return UserMapper.toDto(user);
  }

  @Get()
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.USERS_READ })
  @ApiOperation({ summary: 'List users' })
  @ApiOkResponse({ type: ListUsersResponseDto })
  async list(
    @CurrentUser() caller: RequestUser,
    @Query() query: ListUsersQueryDto,
  ): Promise<ListUsersResponseDto> {
    const result = await this.iam.listUsers(query, caller);
    return UserMapper.toListDto(result);
  }

  @Get('me')
  @Auth({ public: false, ignore_email_confirmation: true })
  @ApiOperation({ summary: 'Get my own profile' })
  @ApiOkResponse({ type: CurrentUserResponseDto })
  async getMe(
    @CurrentUser() user: RequestUser,
  ): Promise<CurrentUserResponseDto> {
    const profile = await this.iam.getUser(user.id, user);
    return UserMapper.toCurrentUserDto(profile, user.permissions);
  }

  @Patch('me')
  @Auth({
    public: false,
    ignore_email_confirmation: [Role.student, Role.teacher],
  })
  @ApiOperation({
    summary: 'Update my own profile',
    description:
      'An academy moderator can also turn their account into a student or teacher account, once. Refresh the tokens afterwards.',
  })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      '`ROLE_CANNOT_BE_CHANGED`: `role` was sent and the main role is not academy moderator.',
  })
  async updateMe(
    @CurrentUser() user: RequestUser,
    @Body() dto: UpdateMyProfileDto,
  ): Promise<UserResponseDto> {
    const updated = await this.iam.updateUser(user.id, dto, user.id);
    return UserMapper.toDto(updated);
  }

  @Get(':id')
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.USERS_READ })
  @ApiOperation({ summary: 'Get a user by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: UserDetailsResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Unknown id, or the user was soft-deleted.',
  })
  async getById(
    @CurrentUser() caller: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<UserDetailsResponseDto> {
    const user = await this.iam.getUser(id, caller);
    return UserMapper.toDetailsDto(user);
  }

  @Patch(':id')
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.USERS_UPDATE })
  @ApiOperation({ summary: 'Update a user' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Unknown id, or the user was soft-deleted.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Email already in use.',
  })
  async update(
    @CurrentUser() caller: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const user = await this.iam.updateUser(id, dto, caller.id);
    return UserMapper.toDto(user);
  }

  @Delete(':id')
  @HttpCode(204)
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.USERS_DELETE })
  @ApiOperation({
    summary: 'Soft-delete a user',
    description: 'Also ends their academy memberships.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Unknown id, or already deleted.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: '`USER_OWNS_ACADEMY`: the user owns an academy.',
  })
  delete(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.iam.deleteUser(id);
  }

  @Put(':id/group')
  @Auth({ roles: Role.super_admin })
  @ApiOperation({
    summary: 'Assign an admin to a permission group',
    description: "Ends the admin's live sessions so their permissions refresh.",
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'The user is not an admin.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Unknown user or group, or either was soft-deleted.',
  })
  async assignGroup(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignUserGroupDto,
  ): Promise<UserResponseDto> {
    const user = await this.iam.assignGroup(id, dto.group_id);
    return UserMapper.toDto(user);
  }

  @Delete(':id/group')
  @HttpCode(204)
  @Auth({ roles: Role.super_admin })
  @ApiOperation({
    summary: "Remove an admin's permission group",
    description:
      'Leaves the admin with no permissions and ends their live sessions.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNoContentResponse({ description: 'The group was cleared.' })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Unknown user, or the user was soft-deleted.',
  })
  unassignGroup(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.iam.unassignGroup(id);
  }
}
