import { plainToInstance } from 'class-transformer';
import type { FileMetadata } from '../../generated/prisma/client';
import type { FileWithUpload, PartUrl } from './multipart-uploads.types';
import { CompletedUploadResponseDto } from './dto/response/completed-upload.dto';
import { PartUrlResponseDto } from './dto/response/part-url.dto';
import { StartedUploadResponseDto } from './dto/response/started-upload.dto';
import { UploadResponseDto } from './dto/response/upload.dto';

export class MultipartUploadsMapper {
  static toStartedDto(upload: {
    id: string;
    part_size: number;
  }): StartedUploadResponseDto {
    return plainToInstance(StartedUploadResponseDto, upload, {
      excludeExtraneousValues: true,
    });
  }

  static toDto(upload: FileWithUpload): UploadResponseDto {
    return plainToInstance(UploadResponseDto, upload, {
      excludeExtraneousValues: true,
    });
  }

  static toPartUrlDtos(urls: PartUrl[]): PartUrlResponseDto[] {
    return plainToInstance(PartUrlResponseDto, urls, {
      excludeExtraneousValues: true,
    });
  }

  static toCompletedDto(file: FileMetadata): CompletedUploadResponseDto {
    return plainToInstance(CompletedUploadResponseDto, file, {
      excludeExtraneousValues: true,
    });
  }
}
