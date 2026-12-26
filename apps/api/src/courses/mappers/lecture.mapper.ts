import type { Lecture } from '../prisma/generated/client';
import { plainToInstance } from 'class-transformer';
import { LectureResponseDto } from '../dto/response/lecture.dto';

export class LectureMapper {
  static toDto(lecture: Lecture): LectureResponseDto {
    return plainToInstance(LectureResponseDto, lecture, {
      excludeExtraneousValues: true,
    });
  }
}
