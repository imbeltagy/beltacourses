import type { FileMetadata } from '@repo/db';
import { plainToInstance } from 'class-transformer';
import { FileMetadataResponseDto } from './dto/response/file-metadata.dto';
import { UploadedFileResponseDto } from './dto/response/uploaded-file.dto';
import { UploadedVideoResponseDto } from './dto/response/uploaded-video.dto';
import type { FileLink } from './storage.types';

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

  static toVideoDto(file: FileMetadata): UploadedVideoResponseDto {
    return plainToInstance(UploadedVideoResponseDto, file, {
      excludeExtraneousValues: true,
    });
  }
}
