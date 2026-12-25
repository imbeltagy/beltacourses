import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiPayloadTooLargeResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnsupportedMediaTypeResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ErrorResponseDto } from '@repo/backend/errors';
import type { RequestUser } from '../auth/auth.types';
import { Auth } from '../auth/auth.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { UploadPartsThrottlerGuard } from './guards/upload-parts-throttler.guard';
import { UploadThrottlerGuard } from './guards/upload-throttler.guard';
import { MultipartUploadsMapper } from './multipart-uploads.mapper';
import { MultipartUploadsService } from './multipart-uploads.service';
import {
  UPLOAD_PARTS_THROTTLE_LIMIT,
  UPLOAD_THROTTLE_TTL,
} from './storage.constants';
import { RecordPartsDto } from './dto/request/record-parts.dto';
import { SignPartsDto } from './dto/request/sign-parts.dto';
import { StartUploadDto } from './dto/request/start-upload.dto';
import { CompletedUploadResponseDto } from './dto/response/completed-upload.dto';
import { PartUrlResponseDto } from './dto/response/part-url.dto';
import { StartedUploadResponseDto } from './dto/response/started-upload.dto';
import { UploadResponseDto } from './dto/response/upload.dto';

const NOT_FOUND = {
  type: ErrorResponseDto,
  description:
    '`UPLOAD_NOT_FOUND`: unknown, of someone else, cancelled, or idle for 4 hours.',
};

/** The guard for all callers of one address must not be stricter than the one per person. */
const PARTS_THROTTLE = {
  default: { limit: UPLOAD_PARTS_THROTTLE_LIMIT, ttl: UPLOAD_THROTTLE_TTL },
};

@ApiTags('uploads')
@Controller('storage/uploads')
@Auth({ caller: 'user' })
@ApiTooManyRequestsResponse({ type: ErrorResponseDto })
export class MultipartUploadsController {
  constructor(private readonly uploads: MultipartUploadsService) {}

  @Post()
  @UseGuards(UploadThrottlerGuard)
  @ApiOperation({
    summary: 'Start the upload of a private video',
    description:
      'One MP4, up to 5 GB, sent to S3 in parts. An upload that is idle for 4 hours is discarded.',
  })
  @ApiCreatedResponse({ type: StartedUploadResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiPayloadTooLargeResponse({
    type: ErrorResponseDto,
    description: '`PAYLOAD_TOO_LARGE`: over 5 GB.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: '`UPLOAD_LIMIT_REACHED`: 10 uploads are open.',
  })
  async start(
    @CurrentUser() user: RequestUser,
    @Body() dto: StartUploadDto,
  ): Promise<StartedUploadResponseDto> {
    const upload = await this.uploads.start(dto, user.id);
    return MultipartUploadsMapper.toStartedDto(upload);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an upload and the parts that arrived' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: UploadResponseDto })
  @ApiNotFoundResponse(NOT_FOUND)
  async get(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<UploadResponseDto> {
    return MultipartUploadsMapper.toDto(await this.uploads.get(id, user.id));
  }

  @Post(':id/part-urls')
  @HttpCode(HttpStatus.OK)
  @Throttle(PARTS_THROTTLE)
  @UseGuards(UploadPartsThrottlerGuard)
  @ApiOperation({ summary: 'Get the URLs that take the parts' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: [PartUrlResponseDto] })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse(NOT_FOUND)
  async signParts(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SignPartsDto,
  ): Promise<PartUrlResponseDto[]> {
    const urls = await this.uploads.signParts(id, dto.part_numbers, user.id);
    return MultipartUploadsMapper.toPartUrlDtos(urls);
  }

  @Post(':id/parts')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle(PARTS_THROTTLE)
  @UseGuards(UploadPartsThrottlerGuard)
  @ApiOperation({ summary: 'Record the parts that S3 took' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse(NOT_FOUND)
  recordParts(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RecordPartsDto,
  ): Promise<void> {
    return this.uploads.recordParts(id, dto.parts, user.id);
  }

  @Post(':id/complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Finish an upload',
    description:
      'Can be repeated. The file can be used from then on; it has no URL and is watched through what uses it. A video that nothing uses is removed after 7 days.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: CompletedUploadResponseDto })
  @ApiNotFoundResponse(NOT_FOUND)
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      '`UPLOAD_INCOMPLETE`: a part is missing. `UPLOAD_SIZE_MISMATCH`: the size is not the declared one, and the upload is removed.',
  })
  @ApiUnsupportedMediaTypeResponse({
    type: ErrorResponseDto,
    description:
      '`UNSUPPORTED_FILE_TYPE`: not an MP4, and the upload is removed.',
  })
  async complete(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CompletedUploadResponseDto> {
    const file = await this.uploads.complete(id, user.id);
    return MultipartUploadsMapper.toCompletedDto(file);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Cancel an upload and remove what arrived' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse(NOT_FOUND)
  abort(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.uploads.abort(id, user.id);
  }
}
