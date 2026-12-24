import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnsupportedMediaTypeResponse,
} from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import {
  AppException,
  ErrorCode,
  ErrorResponseDto,
} from "@repo/backend/errors";
import { Auth } from "../auth/auth.decorator";
import { StorageMapper } from "./storage.mapper";
import { StorageService } from "./storage.service";
import { FORWARDED_IMAGE_UPLOAD } from "./upload.options";
import { FindFilesDto } from "./dto/request/find-files.dto";
import { LinkFilesDto } from "./dto/request/link-files.dto";
import { ReleaseFilesDto } from "./dto/request/release-files.dto";
import { UploadForwardedImageDto } from "./dto/request/upload-forwarded-image.dto";
import { PlaybackUrlResponseDto } from "./dto/response/playback-url.dto";
import { StoredFileResponseDto } from "./dto/response/stored-file.dto";
import { UploadedFileResponseDto } from "./dto/response/uploaded-file.dto";

/**
 * For the API only. Every write can be repeated: an upload is keyed by the id the caller
 * gives it, and a link or a release by the time it happened.
 */
@ApiTags("internal")
@Controller("internal/files")
@Auth({ caller: "api" })
// Every call of the API comes from one address.
@SkipThrottle()
export class InternalFilesController {
  constructor(private readonly storage: StorageService) {}

  @Post("images")
  @UseInterceptors(FileInterceptor("file", FORWARDED_IMAGE_UPLOAD))
  @ApiOperation({
    summary: "Store an image that arrived inside a request of the API",
    description: "It has no uploader, and is removed unless it is linked.",
  })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file", "id", "name"],
      properties: {
        file: { type: "string", format: "binary" },
        id: { type: "string", format: "uuid" },
        name: { type: "string" },
      },
    },
  })
  @ApiCreatedResponse({ type: UploadedFileResponseDto })
  @ApiUnsupportedMediaTypeResponse({ type: ErrorResponseDto })
  async uploadImage(
    @Body() { id, name }: UploadForwardedImageDto,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<UploadedFileResponseDto> {
    if (!file) {
      throw new AppException(ErrorCode.VALIDATION_FAILED, "file is required");
    }
    const image = await this.storage.uploadForwardedImage(id, {
      buffer: file.buffer,
      size: file.size,
      originalname: name,
    });
    return StorageMapper.toUploadedDto(image);
  }

  @Post("find")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Look files up by id or by url",
    description: "Unknown and deleted files are left out.",
  })
  @ApiOkResponse({ type: [StoredFileResponseDto] })
  async find(@Body() dto: FindFilesDto): Promise<StoredFileResponseDto[]> {
    return StorageMapper.toStoredDtos(await this.storage.find(dto));
  }

  @Post("link")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Something saved uses the files" })
  @ApiNoContentResponse()
  link(@Body() { ids, at, sole_use }: LinkFilesDto): Promise<void> {
    return this.storage.link(ids, new Date(at), sole_use);
  }

  @Post("release")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Nothing saved uses the files any more" })
  @ApiNoContentResponse()
  release(@Body() { ids, at }: ReleaseFilesDto): Promise<void> {
    return this.storage.release(ids, new Date(at));
  }

  @Post(":id/playback-url")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "A short-lived link to a private file",
    description: "The caller has checked that the user may watch it.",
  })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiOkResponse({ type: PlaybackUrlResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  async signPlaybackUrl(
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<PlaybackUrlResponseDto> {
    const playback = await this.storage.signPlaybackUrl(id);
    return StorageMapper.toPlaybackDto(playback);
  }
}
