import {
  Body,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ErrorResponseDto } from '@repo/backend/errors';
import { AUTH_THROTTLE } from '../../iam/constants/auth.constants';
import { Auth } from '../../iam/decorators/auth.decorator';
import { UserResponseDto } from '../../iam/dto/response/user.dto';
import { UserMapper } from '../../iam/mappers/user.mapper';
import { RegisterInvitationDto } from '../dto/request/register-invitation.dto';
import { InvitationAnswersService } from '../modules/invitations/invitation-answers.service';
import { IMAGE_UPLOAD } from '../../storage/upload.options';

@ApiTags('auth')
@Controller('auth/register/invitation')
export class InvitationRegistrationController {
  constructor(private readonly answers: InvitationAnswersService) {}

  @Post()
  @Auth({ public: true })
  @Throttle(AUTH_THROTTLE)
  @UseInterceptors(FileInterceptor('avatar', IMAGE_UPLOAD))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Register and accept an academy invitation',
    description:
      'The email and the role come from the invitation. The email is confirmed at once, so none is sent.',
  })
  @ApiCreatedResponse({ type: UserResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: '`INVALID_INVITATION_TOKEN` or `VALIDATION_FAILED`.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      '`EMAIL_ALREADY_EXISTS`: the invited email has an account by now.',
  })
  @ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description: 'Too many attempts.',
  })
  async register(
    @Body() dto: RegisterInvitationDto,
    @UploadedFile() avatar?: Express.Multer.File,
  ): Promise<UserResponseDto> {
    const user = await this.answers.register(dto, avatar);
    return UserMapper.toDto(user);
  }
}
