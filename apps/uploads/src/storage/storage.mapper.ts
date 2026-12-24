import type { FileLink, PlaybackUrl } from "@repo/backend/uploads-contract";
import { plainToInstance } from "class-transformer";
import type { FileMetadata } from "../../generated/prisma/client";
import { PlaybackUrlResponseDto } from "./dto/response/playback-url.dto";
import { StoredFileResponseDto } from "./dto/response/stored-file.dto";
import { FileMetadataResponseDto } from "./dto/response/file-metadata.dto";
import { UploadedFileResponseDto } from "./dto/response/uploaded-file.dto";
import { UploadedVideoResponseDto } from "./dto/response/uploaded-video.dto";

export class StorageMapper {
  static toMetadataDto(file: FileMetadata): FileMetadataResponseDto {
    return plainToInstance(FileMetadataResponseDto, file, {
      excludeExtraneousValues: true,
    });
  }

  static toUploadedDtos(files: FileLink[]): UploadedFileResponseDto[] {
    return plainToInstance(UploadedFileResponseDto, files, {
      excludeExtraneousValues: true,
    });
  }

  static toUploadedDto(file: FileLink): UploadedFileResponseDto {
    return plainToInstance(UploadedFileResponseDto, file, {
      excludeExtraneousValues: true,
    });
  }

  static toStoredDtos(files: FileMetadata[]): StoredFileResponseDto[] {
    return plainToInstance(StoredFileResponseDto, files, {
      excludeExtraneousValues: true,
    });
  }

  static toPlaybackDto(playback: PlaybackUrl): PlaybackUrlResponseDto {
    return plainToInstance(PlaybackUrlResponseDto, playback, {
      excludeExtraneousValues: true,
    });
  }

  static toVideoDto(file: FileMetadata): UploadedVideoResponseDto {
    return plainToInstance(UploadedVideoResponseDto, file, {
      excludeExtraneousValues: true,
    });
  }
}
