import { ErrorResponseDto } from '@repo/backend/errors';
import { Controller, Get } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Auth } from '../iam/decorators/auth.decorator';
import { HealthStatusResponseDto } from './dto/response/health-status.dto';
import { HealthCheckService } from './health-check.service';

@ApiTags('health-check')
@Controller('/health-check')
export class HealthCheckController {
  constructor(private readonly healthCheckService: HealthCheckService) {}

  @Get()
  @Auth({ public: true })
  @ApiOperation({ summary: 'Check Postgres, Redis and ledger connectivity' })
  @ApiOkResponse({ type: HealthStatusResponseDto })
  @ApiServiceUnavailableResponse({
    type: ErrorResponseDto,
    description: 'Postgres or Redis is unreachable.',
  })
  async getStatus(): Promise<HealthStatusResponseDto> {
    const status = await this.healthCheckService.getStatus();
    if (status.postgres === 'down' || status.redis === 'down') {
      throw new AppException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `postgres: ${status.postgres}, redis: ${status.redis}`,
      );
    }
    return status;
  }
}
