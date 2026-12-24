import { Body, Controller, Get, Patch } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@repo/backend/errors';
import { MODERATOR_ROLES } from '../../iam/constants/auth.constants';
import { PERMISSIONS } from '../../iam/constants/permissions.constants';
import { Auth } from '../../iam/decorators/auth.decorator';
import { UpdatePlatformFeesDto } from '../dto/request/update-platform-fees.dto';
import { PlatformFeesResponseDto } from '../dto/response/platform-fees.dto';
import { PlatformFeesMapper } from '../mappers/platform-fees.mapper';
import { PlatformFeesService } from '../modules/platform-fees/platform-fees.service';

@ApiTags('platform fees')
@Controller('platform-fees')
export class PlatformFeesController {
  constructor(private readonly fees: PlatformFeesService) {}

  @Get()
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.FEES_READ })
  @ApiOperation({ summary: 'Get the platform fees (admins only)' })
  @ApiOkResponse({ type: PlatformFeesResponseDto })
  async get(): Promise<PlatformFeesResponseDto> {
    return PlatformFeesMapper.toDto(await this.fees.find());
  }

  @Patch()
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.FEES_UPDATE })
  @ApiOperation({
    summary: 'Change the platform fees (admins only)',
    description: 'At once for every future sale. Past sales keep their fee.',
  })
  @ApiOkResponse({ type: PlatformFeesResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: '`VALIDATION_FAILED`',
  })
  async update(
    @Body() dto: UpdatePlatformFeesDto,
  ): Promise<PlatformFeesResponseDto> {
    return PlatformFeesMapper.toDto(await this.fees.update(dto));
  }
}
