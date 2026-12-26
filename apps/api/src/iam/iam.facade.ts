import { Injectable, Logger } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { EmailLocale } from '@repo/backend/email';
import type { Paginated } from '@repo/backend/pagination';
import { Role } from './prisma/generated/client';
import {
  FIRST_PASSWORD_TOKEN_TTL_SECONDS,
  FORGOT_PASSWORD_TOKEN_TTL_SECONDS,
} from './constants/token.constants';
import { isModerator } from './constants/auth.constants';
import { PERMISSIONS } from './constants/permissions.constants';
import { hasGlobalPermission } from './utils/permissions.util';
import { AccountEmailsService } from '../email/account-emails.service';
import type { FileToUpload } from '@repo/backend/multipart';
import { AuthService } from './modules/auth/auth.service';
import { SessionService } from './modules/auth/session.service';
import { GroupsService } from './modules/groups/groups.service';
import { UserService } from './modules/user/user.service';
import type { ChangePasswordDto } from './dto/request/change-password.dto';
import type { CreateGroupDto } from './dto/request/create-group.dto';
import type { CreateUserDto } from './dto/request/create-user.dto';
import type { ListGroupsQueryDto } from './dto/request/list-groups.dto';
import type { ListUsersQueryDto } from './dto/request/list-users.dto';
import type { LoginDto } from './dto/request/login.dto';
import type { RegisterAcademyDto } from './dto/request/register-academy.dto';
import type { RegisterDto } from './dto/request/register.dto';
import type { ResetPasswordDto } from './dto/request/reset-password.dto';
import type { UpdateGroupDto } from './dto/request/update-group.dto';
import type { UpdateMyProfileDto } from './dto/request/update-my-profile.dto';
import type { UpdateUserDto } from './dto/request/update-user.dto';
import type { LoginResponseDto } from './dto/response/login.dto';
import type { PermissionCatalogResponse } from './dto/response/permission-catalog.dto';
import type { RefreshResponseDto } from './dto/response/refresh.dto';
import type {
  AuthKind,
  GroupWithRelations,
  RequestUser,
  UserWithRelations,
} from './types/auth.types';
import type {
  PublicProfile,
  PublicProfilesQuery,
  UserContact,
  UserDetails,
  UserName,
} from './types/user.types';
import type { InvitationToAnswer } from './utils/invitation.util';
import { EmailConfirmationService } from './modules/auth/email-confirmation.service';
import { PasswordResetService } from './modules/auth/password-reset.service';
import { PasswordService } from './modules/auth/password.service';

/**
 * The only entry point controllers and other features use. Holds every rule that spans more
 * than one sub-service; the sub-services never inject each other.
 */
@Injectable()
export class IamFacade {
  private readonly logger = new Logger(IamFacade.name);

  constructor(
    private readonly authService: AuthService,
    private readonly passwordService: PasswordService,
    private readonly passwordResetService: PasswordResetService,
    private readonly emailConfirmationService: EmailConfirmationService,
    private readonly sessionService: SessionService,
    private readonly userService: UserService,
    private readonly groupsService: GroupsService,
    private readonly accountEmails: AccountEmailsService,
  ) {}

  // ---- auth ----

  async register(
    dto: RegisterDto,
    avatar: FileToUpload | undefined,
    locale: EmailLocale,
  ): Promise<UserWithRelations> {
    const hashedPassword = await this.passwordService.hash(dto.password);
    const user = await this.userService.create(
      {
        email: dto.email,
        name: dto.name,
        role: dto.role,
      },
      hashedPassword,
      avatar && { file: avatar },
    );
    await this.sendFirstConfirmationLink(user, locale);
    return user;
  }

  async registerAcademy(
    dto: RegisterAcademyDto,
    files: { avatar?: FileToUpload; logo?: FileToUpload },
    locale: EmailLocale,
  ): Promise<UserWithRelations> {
    const hashedPassword = await this.passwordService.hash(dto.password);
    const user = await this.userService.createAcademyOwner(
      { email: dto.email, name: dto.name },
      hashedPassword,
      {
        name: dto.academy_name,
        description: dto.academy_description,
        logo: files.logo && { file: files.logo },
      },
      files.avatar && { file: files.avatar },
    );
    await this.sendFirstConfirmationLink(user, locale);
    return user;
  }

  /** The invitation confirms the email, so no confirmation link is sent. */
  async registerInvited(
    invitation: InvitationToAnswer,
    { name, password }: Pick<RegisterDto, 'name' | 'password'>,
    avatar?: FileToUpload,
  ): Promise<UserWithRelations> {
    const hashedPassword = await this.passwordService.hash(password);
    return this.userService.createInvited(
      invitation,
      { name, hashedPassword },
      avatar && { file: avatar },
    );
  }

  checkEmail(email: string): Promise<void> {
    return this.userService.assertEmailIsFree(email);
  }

  async confirmEmail(token: string): Promise<void> {
    const { userId, email } =
      await this.emailConfirmationService.verifyToken(token);
    const confirmed = await this.userService.confirmEmail(userId, email);
    if (!confirmed) {
      throw new AppException(ErrorCode.INVALID_CONFIRMATION_TOKEN);
    }
  }

  async resendConfirmation(
    caller: RequestUser,
    locale: EmailLocale,
  ): Promise<void> {
    const user = await this.userService.findById(caller.id);
    if (user.confirmed) return;

    const sent = await this.sendConfirmationLink(user, locale);
    if (!sent) throw new AppException(ErrorCode.EMAIL_ALREADY_SENT);
  }

  /** Never throws: the account exists, and the user can ask for a new link. */
  private async sendFirstConfirmationLink(
    user: UserWithRelations,
    locale: EmailLocale,
  ): Promise<void> {
    try {
      await this.sendConfirmationLink(user, locale);
    } catch (error) {
      this.logger.error(
        `Could not issue a confirmation link: ${String(error)}`,
      );
    }
  }

  /** False when the user was already emailed a moment ago. */
  private async sendConfirmationLink(
    user: UserWithRelations,
    locale: EmailLocale,
  ): Promise<boolean> {
    const mayEmail = await this.emailConfirmationService.startEmailCooldown(
      user.id,
    );
    if (!mayEmail) return false;

    const token = await this.emailConfirmationService.issueToken(user);
    const sent = await this.accountEmails.sendEmailConfirmation(
      user,
      token,
      locale,
    );
    if (!sent) await this.emailConfirmationService.clearEmailCooldown(user.id);
    return true;
  }

  async login(dto: LoginDto): Promise<LoginResponseDto> {
    return this.signIn(dto, 'client');
  }

  async loginModerator(dto: LoginDto): Promise<LoginResponseDto> {
    return this.signIn(dto, 'moderator');
  }

  async refresh(refreshToken: string): Promise<RefreshResponseDto> {
    const claims = this.authService.verifyRefreshToken(refreshToken);

    let user: UserWithRelations;
    try {
      user = await this.userService.findById(claims.userId);
    } catch (error) {
      if (
        error instanceof AppException &&
        error.error === ErrorCode.USER_NOT_FOUND
      ) {
        // Deleted since login: the session must not outlive the account.
        await this.sessionService.remove(claims.sid, claims.userId);
        throw new AppException(ErrorCode.UNAUTHORIZED);
      }
      throw error;
    }

    const permissions = await this.loadPermissions(user);
    return this.authService.refresh(claims, refreshToken, user, permissions);
  }

  logout(user: RequestUser): Promise<void> {
    return this.authService.logout(user);
  }

  /** Returns before the work is done, so timing never reveals who has an account. */
  forgotPassword(email: string, locale: EmailLocale): void {
    this.sendResetLink(email, locale).catch((error: unknown) =>
      this.logger.error(
        `Could not handle a forgot-password request: ${String(error)}`,
      ),
    );
  }

  async resetPassword(dto: ResetPasswordDto): Promise<LoginResponseDto> {
    const claims = this.passwordResetService.verifyToken(dto.token);
    const user = await this.findResetUser(claims.sub);
    await this.passwordResetService.assertUsable(claims);

    const hashedPassword = await this.hashNewPassword(
      dto.new_password,
      user.hashed_password,
    );
    await this.passwordResetService.consume(claims);

    const updated = await this.userService.resetPassword(user, hashedPassword);
    if (!updated) throw new AppException(ErrorCode.INVALID_RESET_TOKEN);

    if (dto.logout_other_sessions) {
      await this.sessionService.removeAllForUser(user.id);
    }
    return this.startSession(user.id);
  }

  async changePassword(
    caller: RequestUser,
    dto: ChangePasswordDto,
  ): Promise<LoginResponseDto> {
    const user = await this.userService.findById(caller.id);
    await this.assertOldPassword(dto.old_password, user.hashed_password);

    const hashedPassword = await this.hashNewPassword(
      dto.new_password,
      user.hashed_password,
    );
    await this.passwordResetService.cancelToken(user.id);
    const updated = await this.userService.updatePassword(user, hashedPassword);
    if (!updated) throw new AppException(ErrorCode.INCORRECT_PASSWORD);

    await this.sessionService.remove(caller.sid, user.id);
    if (dto.logout_other_sessions) {
      await this.sessionService.removeAllForUser(user.id);
    }
    return this.startSession(user.id);
  }

  private async sendResetLink(
    email: string,
    locale: EmailLocale,
  ): Promise<void> {
    const user = await this.userService.findByEmailWithPassword(email);
    if (!user) return;

    const mayEmail = await this.passwordResetService.startEmailCooldown(
      user.id,
    );
    if (!mayEmail) return;

    const token = await this.passwordResetService.issueToken(
      user,
      FORGOT_PASSWORD_TOKEN_TTL_SECONDS,
    );
    await this.accountEmails.sendPasswordReset(user, token, locale);
  }

  private async findResetUser(id: string): Promise<UserWithRelations> {
    try {
      return await this.userService.findById(id);
    } catch (error) {
      if (
        error instanceof AppException &&
        error.error === ErrorCode.USER_NOT_FOUND
      ) {
        throw new AppException(ErrorCode.INVALID_RESET_TOKEN);
      }
      throw error;
    }
  }

  private async assertOldPassword(
    oldPassword: string,
    currentHash: string | null,
  ): Promise<void> {
    if (!(await this.passwordService.compare(oldPassword, currentHash))) {
      throw new AppException(ErrorCode.INCORRECT_PASSWORD);
    }
  }

  private async hashNewPassword(
    newPassword: string,
    currentHash: string | null,
  ): Promise<string> {
    if (await this.passwordService.compare(newPassword, currentHash)) {
      throw new AppException(ErrorCode.PASSWORD_UNCHANGED);
    }
    return this.passwordService.hash(newPassword);
  }

  private async startSession(userId: string): Promise<LoginResponseDto> {
    const user = await this.userService.findById(userId);
    const permissions = await this.loadPermissions(user);
    return this.authService.startSession(user, permissions);
  }

  private async signIn(
    dto: LoginDto,
    kind: AuthKind,
  ): Promise<LoginResponseDto> {
    const user = await this.verifyCredentials(dto.email, dto.password);
    const permissions = await this.loadPermissions(user);
    return this.authService.login(user, kind, permissions);
  }

  private async loadPermissions(user: UserWithRelations): Promise<string[]> {
    if (user.role !== Role.admin || !user.group_id) return [];
    return this.groupsService.findPermissions(user.group_id);
  }

  private async verifyCredentials(
    email: string,
    password: string,
  ): Promise<UserWithRelations> {
    const user = await this.userService.findByEmailWithPassword(email);
    if (!user) throw new AppException(ErrorCode.INVALID_CREDENTIALS);

    await this.authService.verifyPassword(password, user.hashed_password);

    const profile = await this.userService.findById(user.id);
    // Replaced while bcrypt ran: a session opened now would outlive the reset.
    if (profile.hashed_password !== user.hashed_password) {
      throw new AppException(ErrorCode.INVALID_CREDENTIALS);
    }
    return profile;
  }

  // ---- users ----

  async createUser(
    dto: CreateUserDto,
    callerId: string,
    locale: EmailLocale,
  ): Promise<UserWithRelations> {
    const user = await this.userService.create(
      dto,
      null,
      dto.avatar_id ? { id: dto.avatar_id, uploaderId: callerId } : undefined,
    );
    await this.sendFirstPasswordLink(user, locale);
    return user;
  }

  /** Never throws: the account exists, and "forgot password" can send a new link. */
  private async sendFirstPasswordLink(
    user: UserWithRelations,
    locale: EmailLocale,
  ): Promise<void> {
    try {
      const token = await this.passwordResetService.issueToken(
        user,
        FIRST_PASSWORD_TOKEN_TTL_SECONDS,
      );
      await this.accountEmails.sendAccountCreated(user, token, locale);
    } catch (error) {
      this.logger.error(
        `Could not issue a first-password link: ${String(error)}`,
      );
    }
  }

  listUsers(
    query: ListUsersQueryDto,
    caller: RequestUser,
  ): Promise<Paginated<UserWithRelations>> {
    return this.userService.list(
      this.canSeeAcademies(caller)
        ? query
        : { ...query, academy_id: undefined },
    );
  }

  async getUser(id: string, caller: RequestUser): Promise<UserDetails> {
    const user = await this.userService.findDetails(id);
    return this.canSeeAcademies(caller)
      ? user
      : { ...user, academy_memberships: null };
  }

  /** For an email from another module. `null` when the account was deleted. */
  findContact(id: string): Promise<UserContact | null> {
    return this.userService.findContact(id);
  }

  /** For lists of another module. Unknown and deleted users are left out. */
  findUserNames(ids: string[]): Promise<UserName[]> {
    return this.userService.findNames(ids);
  }

  /** Live accounts among `ids`, by name. */
  listPublicProfiles(
    ids: string[],
    query: PublicProfilesQuery,
  ): Promise<Paginated<PublicProfile>> {
    return this.userService.listPublicProfiles(ids, query);
  }

  findPublicProfiles(ids: string[]): Promise<PublicProfile[]> {
    return this.userService.findPublicProfiles(ids);
  }

  /** A client only ever asks about themselves. */
  private canSeeAcademies(caller: RequestUser): boolean {
    return (
      !isModerator(caller.role) ||
      hasGlobalPermission(caller, PERMISSIONS.ACADEMIES_READ)
    );
  }

  updateUser(
    id: string,
    dto: UpdateUserDto | UpdateMyProfileDto,
    callerId: string,
  ): Promise<UserWithRelations> {
    return this.userService.update(id, dto, callerId);
  }

  async deleteUser(id: string): Promise<void> {
    await this.userService.softDelete(id);
    await this.sessionService.removeAllForUser(id);
    await this.passwordResetService.cancelToken(id);
  }

  async assignGroup(
    userId: string,
    groupId: string,
  ): Promise<UserWithRelations> {
    const user = await this.userService.findById(userId);

    if (user.role !== Role.admin) {
      throw new AppException(ErrorCode.ONLY_ADMIN_CAN_HAVE_GROUP);
    }

    await this.groupsService.findById(groupId);

    const updated = await this.userService.setGroup(userId, groupId);

    await this.sessionService.removeAllForUser(userId);

    return updated;
  }

  async unassignGroup(userId: string): Promise<void> {
    await this.userService.findById(userId);
    await this.userService.setGroup(userId, null);
    await this.sessionService.removeAllForUser(userId);
  }

  // ---- groups ----

  permissionCatalog(): PermissionCatalogResponse {
    return this.groupsService.permissionCatalog();
  }

  createGroup(dto: CreateGroupDto): Promise<GroupWithRelations> {
    return this.groupsService.create(dto);
  }

  listGroups(
    query: ListGroupsQueryDto,
  ): Promise<Paginated<GroupWithRelations>> {
    return this.groupsService.list(query);
  }

  getGroup(id: string): Promise<GroupWithRelations> {
    return this.groupsService.findById(id);
  }

  async updateGroup(
    id: string,
    dto: UpdateGroupDto,
  ): Promise<GroupWithRelations> {
    const updated = await this.groupsService.update(id, dto);

    if (dto.permissions !== undefined) {
      const memberIds = await this.userService.findIdsByGroup(id);
      await this.sessionService.removeAllForUsers(memberIds);
    }

    return updated;
  }

  async deleteGroup(id: string): Promise<void> {
    const memberIds = await this.userService.findIdsByGroup(id);
    await this.groupsService.delete(id);
    await this.sessionService.removeAllForUsers(memberIds);
  }
}
