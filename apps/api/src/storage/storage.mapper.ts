import type { FileMetadata } from '@repo/db';
import { plainToInstance } from 'class-transformer';
import { FileMetadataResponseDto } from './dto/response/file-metadata.dto';
import { UploadedVideoResponseDto } from './dto/response/uploaded-video.dto';

export class StorageMapper {
  static toMetadataDto(file: FileMetadata): FileMetadataResponseDto {
    return plainToInstance(FileMetadataResponseDto, file, {
      excludeExtraneousValues: true,
    });
  }

  static toVideoDto(file: FileMetadata): UploadedVideoResponseDto {
    return plainToInstance(UploadedVideoResponseDto, file, {
      excludeExtraneousValues: true,
    });
  }
}
