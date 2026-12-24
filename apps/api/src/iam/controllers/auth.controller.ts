import { EmailLocaleParam, type EmailLocale } from '@repo/backend/email';
import { ErrorResponseDto } from '@repo/backend/errors';
import {
  Body,
  Controller,
  HttpCode,
  Post,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import {
  FileFieldsInterceptor,
  FileInterceptor,
} from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiConsumes,
  ApiCreatedResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../decorators/current-user.decorator';
import type { RequestUser } from '../types/auth.types';
import { UserResponseDto } from '../dto/response/user.dto';
import { AUTH_THROTTLE, REFRESH_THROTTLE } from '../constants/auth.constants';
import { UserMapper } from '../mappers/user.mapper';
import { IamFacade } from '../iam.facade';
import { Auth } from '../decorators/auth.decorator';
import { ChangePasswordDto } from '../dto/request/change-password.dto';
import { CheckEmailDto } from '../dto/request/check-email.dto';
import { ConfirmEmailDto } from '../dto/request/confirm-email.dto';
import { ForgotPasswordDto } from '../dto/request/forgot-password.dto';
import { LoginDto } from '../dto/request/login.dto';
import { RefreshDto } from '../dto/request/refresh.dto';
import { RegisterAcademyDto } from '../dto/request/register-academy.dto';
import { RegisterDto } from '../dto/request/register.dto';
import { ResetPasswordDto } from '../dto/request/reset-password.dto';
import { LoginResponseDto } from '../dto/response/login.dto';
import { RefreshResponseDto } from '../dto/response/refresh.dto';
import { IMAGE_UPLOAD } from '../../storage/upload.options';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly iam: IamFacade) {}

  @Post('register')
  @Auth({ public: true })
  @Throttle(AUTH_THROTTLE)
  @UseInterceptors(FileInterceptor('avatar', IMAGE_UPLOAD))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Register as a student or a teacher',
    description: 'Emails a link to confirm the address, valid for 24 hours.',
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
  @ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description: 'Too many attempts.',
  })
  async register(
    @Body() dto: RegisterDto,
    @UploadedFile() avatar: Express.Multer.File | undefined,
    @EmailLocaleParam() locale: EmailLocale,
  ): Promise<UserResponseDto> {
    const user = await this.iam.register(dto, avatar, locale);
    return UserMapper.toDto(user);
  }

  @Post('register/academy')
  @Auth({ public: true })
  @Throttle(AUTH_THROTTLE)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'avatar', maxCount: 1 },
        { name: 'academy_logo', maxCount: 1 },
      ],
      IMAGE_UPLOAD,
    ),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Register together with a new academy',
    description:
      'Creates an academy moderator who owns the academy. Emails a link to confirm the address, valid for 24 hours.',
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
  @ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description: 'Too many attempts.',
  })
  async registerAcademy(
    @Body() dto: RegisterAcademyDto,
    @UploadedFiles()
    files:
      | { avatar?: Express.Multer.File[]; academy_logo?: Express.Multer.File[] }
      | undefined,
    @EmailLocaleParam() locale: EmailLocale,
  ): Promise<UserResponseDto> {
    const user = await this.iam.registerAcademy(
      dto,
      { avatar: files?.avatar?.[0], logo: files?.academy_logo?.[0] },
      locale,
    );
    return UserMapper.toDto(user);
  }

  @Post('check-email')
  @Auth({ public: true })
  @HttpCode(204)
  @Throttle(AUTH_THROTTLE)
  @ApiOperation({ summary: 'Check that an email is free to register with' })
  @ApiNoContentResponse({ description: 'The email is free.' })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: '`EMAIL_ALREADY_EXISTS`: email already in use.',
  })
  @ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description: 'Too many attempts.',
  })
  checkEmail(@Body() dto: CheckEmailDto): Promise<void> {
    return this.iam.checkEmail(dto.email);
  }

  @Post('login')
  @Auth({ public: true })
  @HttpCode(200)
  @Throttle(AUTH_THROTTLE)
  @ApiOperation({ summary: 'Log in with email and password (clients only)' })
  @ApiOkResponse({ type: LoginResponseDto })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Invalid credentials.',
  })
  @ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description: 'Too many attempts.',
  })
  login(@Body() dto: LoginDto): Promise<LoginResponseDto> {
    return this.iam.login(dto);
  }

  @Post('moderators/login')
  @Auth({ public: true })
  @HttpCode(200)
  @Throttle(AUTH_THROTTLE)
  @ApiOperation({ summary: 'Log in as staff (admin or super_admin only)' })
  @ApiOkResponse({ type: LoginResponseDto })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Invalid credentials.',
  })
  @ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description: 'Too many attempts.',
  })
  loginModerator(@Body() dto: LoginDto): Promise<LoginResponseDto> {
    return this.iam.loginModerator(dto);
  }

  @Post('refresh')
  @Auth({ public: true })
  @HttpCode(200)
  @Throttle(REFRESH_THROTTLE)
  @ApiOperation({ summary: 'Exchange a refresh token for a new access token' })
  @ApiOkResponse({ type: RefreshResponseDto })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Invalid, expired or revoked refresh token.',
  })
  @ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description: 'Too many attempts.',
  })
  refresh(@Body() dto: RefreshDto): Promise<RefreshResponseDto> {
    return this.iam.refresh(dto.refresh_token);
  }

  @Post('logout')
  @HttpCode(204)
  @Auth({ public: false, ignore_email_confirmation: true })
  @ApiOperation({ summary: 'Log out (ends the current session)' })
  @ApiNoContentResponse()
  logout(@CurrentUser() user: RequestUser): Promise<void> {
    return this.iam.logout(user);
  }

  @Post('confirm-email')
  @Auth({ public: true })
  @HttpCode(204)
  @ApiOperation({
    summary: 'Confirm an email with the token from an emailed link',
    description:
      'Clients and moderators. Needs no session. Repeating the request succeeds again until the token expires.',
  })
  @ApiNoContentResponse({ description: 'The email is confirmed.' })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      '`INVALID_CONFIRMATION_TOKEN` (unknown or expired, or the user was deleted or has another email) or `VALIDATION_FAILED`.',
  })
  confirmEmail(@Body() dto: ConfirmEmailDto): Promise<void> {
    return this.iam.confirmEmail(dto.token);
  }

  @Post('resend-confirmation')
  @Auth({ public: false, ignore_email_confirmation: true })
  @HttpCode(204)
  @ApiOperation({
    summary: 'Email me a new link to confirm my address',
    description:
      'The link lasts 24 hours and earlier links keep working. Sends nothing when the email is already confirmed.',
  })
  @ApiHeader({
    name: 'Accept-Language',
    required: false,
    description:
      'Language of the email, `en` or `ar`. Anything else gets `en`.',
  })
  @ApiNoContentResponse({
    description: 'Sent, or the email was already confirmed.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      '`EMAIL_ALREADY_SENT`: a confirmation email was sent less than a minute ago.',
  })
  resendConfirmation(
    @CurrentUser() user: RequestUser,
    @EmailLocaleParam() locale: EmailLocale,
  ): Promise<void> {
    return this.iam.resendConfirmation(user, locale);
  }

  @Post('forgot-password')
  @Auth({ public: true })
  @HttpCode(204)
  @Throttle(AUTH_THROTTLE)
  @ApiOperation({
    summary: 'Email a link to reset the password',
    description:
      'Clients and moderators. The answer is the same for an unknown email. The link lasts 30 minutes, and an account gets at most one email per minute.',
  })
  @ApiHeader({
    name: 'Accept-Language',
    required: false,
    description:
      'Language of the email, `en` or `ar`. Anything else gets `en`.',
  })
  @ApiNoContentResponse({
    description: 'Accepted, whether or not the account exists.',
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: '`VALIDATION_FAILED`: not an email address.',
  })
  @ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description: 'Too many attempts.',
  })
  forgotPassword(
    @Body() dto: ForgotPasswordDto,
    @EmailLocaleParam() locale: EmailLocale,
  ): void {
    this.iam.forgotPassword(dto.email, locale);
  }

  @Post('reset-password')
  @Auth({ public: true })
  @HttpCode(200)
  @Throttle(AUTH_THROTTLE)
  @ApiOperation({
    summary: 'Set a new password with the token from an emailed link',
    description:
      'Clients and moderators. Confirms the email and signs the user in.',
  })
  @ApiOkResponse({ type: LoginResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      '`INVALID_RESET_TOKEN` (forged, expired, used or replaced), `PASSWORD_UNCHANGED` (the token stays usable) or `VALIDATION_FAILED`.',
  })
  @ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description: 'Too many attempts.',
  })
  resetPassword(@Body() dto: ResetPasswordDto): Promise<LoginResponseDto> {
    return this.iam.resetPassword(dto);
  }

  @Post('change-password')
  @Auth({ public: false, ignore_email_confirmation: true })
  @HttpCode(200)
  @Throttle(AUTH_THROTTLE)
  @ApiOperation({
    summary: 'Change my own password',
    description: 'Replaces the current session with a new one.',
  })
  @ApiOkResponse({ type: LoginResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      '`INCORRECT_PASSWORD` (wrong old password), `PASSWORD_UNCHANGED` or `VALIDATION_FAILED`.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Not signed in.',
  })
  @ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description: 'Too many attempts.',
  })
  changePassword(
    @CurrentUser() user: RequestUser,
    @Body() dto: ChangePasswordDto,
  ): Promise<LoginResponseDto> {
    return this.iam.changePassword(user, dto);
  }
}
