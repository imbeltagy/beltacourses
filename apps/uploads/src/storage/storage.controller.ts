import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiPayloadTooLargeResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnsupportedMediaTypeResponse,
} from '@nestjs/swagger';
import {
  AppException,
  ErrorCode,
  ErrorResponseDto,
} from '@repo/backend/errors';
import { Auth } from '../auth/auth.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import type { RequestUser } from '../auth/auth.types';
import { UploadThrottlerGuard } from './guards/upload-throttler.guard';
import { IMAGES_MAX_COUNT } from './storage.constants';
import { StorageMapper } from './storage.mapper';
import { StorageService } from './storage.service';
import {
  AVATAR_UPLOAD,
  IMAGE_LIST_UPLOAD,
  VIDEO_UPLOAD,
} from './upload.options';
import { SoftDeleteFilesDto } from './dto/request/soft-delete-files.dto';
import { FileMetadataResponseDto } from './dto/response/file-metadata.dto';
import { SoftDeleteFilesResponseDto } from './dto/response/soft-delete-files.dto';
import { UploadedFileResponseDto } from './dto/response/uploaded-file.dto';
import { UploadedVideoResponseDto } from './dto/response/uploaded-video.dto';

@ApiTags('storage')
@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Post('avatar')
  @Auth({ caller: 'user', unconfirmed: ['student', 'teacher'] })
  @UseGuards(UploadThrottlerGuard)
  @UseInterceptors(FileInterceptor('file', AVATAR_UPLOAD))
  @ApiOperation({
    summary: 'Upload a profile image',
    description:
      'As `POST /storage`, for one image. Open to a student or a teacher who has not confirmed the email yet.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiCreatedResponse({ type: UploadedFileResponseDto })
  @ApiUnsupportedMediaTypeResponse({ type: ErrorResponseDto })
  @ApiPayloadTooLargeResponse({ type: ErrorResponseDto })
  async uploadAvatar(
    @CurrentUser() user: RequestUser,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<UploadedFileResponseDto> {
    if (!file) {
      throw new AppException(ErrorCode.VALIDATION_FAILED, 'file is required');
    }
    const image = await this.storageService.uploadAvatar(file, user.id);
    return StorageMapper.toUploadedDto(image);
  }

  @Post()
  @Auth({ caller: 'user' })
  @UseGuards(UploadThrottlerGuard)
  @UseInterceptors(
    FilesInterceptor('files', IMAGES_MAX_COUNT, IMAGE_LIST_UPLOAD),
  )
  @ApiOperation({
    summary: 'Upload one or more images',
    description:
      'JPEG, PNG, WebP or GIF, up to 5 MB each and 10 per request. Returns a list in the same order as the request. An image that nothing uses is removed after 7 days.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['files'],
      properties: {
        files: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
          description:
            'One or more images. Repeat the field for multiple images.',
        },
      },
    },
  })
  @ApiCreatedResponse({ type: [UploadedFileResponseDto] })
  @ApiUnsupportedMediaTypeResponse({
    type: ErrorResponseDto,
    description: '`UNSUPPORTED_FILE_TYPE`: one of them is not such an image.',
  })
  @ApiPayloadTooLargeResponse({
    type: ErrorResponseDto,
    description: '`PAYLOAD_TOO_LARGE`: one of them is over 5 MB.',
  })
  @ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description:
      'More than 30 uploads in a minute, images and videos together.',
  })
  async upload(
    @CurrentUser() user: RequestUser,
    @UploadedFiles() files: Express.Multer.File[],
  ): Promise<UploadedFileResponseDto[]> {
    const images = await this.storageService.uploadImages(files, user.id);
    return StorageMapper.toUploadedDtos(images);
  }

  @Post('videos')
  @Auth({ caller: 'user' })
  @UseGuards(UploadThrottlerGuard)
  @UseInterceptors(FileInterceptor('file', VIDEO_UPLOAD))
  @ApiOperation({
    summary: 'Upload a private video',
    description:
      'One MP4, up to 200 MB. It has no URL: it is watched through what uses it. A video that nothing uses is removed after 7 days.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiCreatedResponse({ type: UploadedVideoResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: '`VALIDATION_FAILED`: there is no file.',
  })
  @ApiUnsupportedMediaTypeResponse({
    type: ErrorResponseDto,
    description: '`UNSUPPORTED_FILE_TYPE`: not an MP4.',
  })
  @ApiPayloadTooLargeResponse({
    type: ErrorResponseDto,
    description: '`PAYLOAD_TOO_LARGE`: over 200 MB.',
  })
  @ApiTooManyRequestsResponse({
    type: ErrorResponseDto,
    description:
      'More than 30 uploads in a minute, images and videos together.',
  })
  async uploadVideo(
    @CurrentUser() user: RequestUser,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<UploadedVideoResponseDto> {
    if (!file) {
      throw new AppException(ErrorCode.VALIDATION_FAILED, 'file is required');
    }
    const video = await this.storageService.uploadVideo(file, user.id);
    return StorageMapper.toVideoDto(video);
  }

  @Delete('soft')
  @Auth({ caller: 'user', role: 'super_admin' })
  @ApiOperation({
    summary: 'Soft-delete files',
    description: 'A background job removes them for good, within two weeks.',
  })
  @ApiOkResponse({ type: SoftDeleteFilesResponseDto })
  async softDelete(
    @Body() dto: SoftDeleteFilesDto,
  ): Promise<SoftDeleteFilesResponseDto> {
    const deleted = await this.storageService.softDeleteMany(dto.ids);
    return { deleted };
  }

  @Get(':id')
  @Auth({ caller: 'user' })
  @ApiOperation({
    summary: 'Get file metadata by id',
    description:
      'Soft-deleted files are treated as missing and return 404, and so is a private file of someone else.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: FileMetadataResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description:
      'Unknown id, the file was soft-deleted, or it is private and not yours.',
  })
  async getById(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<FileMetadataResponseDto> {
    const file = await this.storageService.getById(id, user.id);
    return StorageMapper.toMetadataDto(file);
  }
}
