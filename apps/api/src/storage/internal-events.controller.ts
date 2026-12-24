import {
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiNoContentResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  AppException,
  ErrorCode,
  ErrorResponseDto,
} from '@repo/backend/errors';
import { OutboxService } from '../events/outbox.service';
import { Auth } from '../iam/decorators/auth.decorator';
import { UploadsAppGuard } from './guards/uploads-app.guard';

@ApiTags('internal')
@Controller('internal/events')
export class InternalEventsController {
  constructor(private readonly outbox: OutboxService) {}

  @Post('deliver')
  @Auth({ public: true })
  @UseGuards(UploadsAppGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Deliver the waiting events now',
    description:
      'For the upload service, with an app token, before it removes files.',
  })
  @ApiNoContentResponse()
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  @ApiServiceUnavailableResponse({
    type: ErrorResponseDto,
    description: 'Some events about files are still waiting.',
  })
  async deliver(): Promise<void> {
    // Only an event about files can change what may be removed.
    const waiting = await this.outbox.processAndCount('files.');
    if (waiting > 0) {
      throw new AppException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${waiting} file event(s) still waiting: the clean-up removes nothing until they are delivered`,
      );
    }
  }
}
