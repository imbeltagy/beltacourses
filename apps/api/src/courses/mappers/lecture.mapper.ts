import type { Lecture } from '@repo/db';
import { plainToInstance } from 'class-transformer';
import { LectureResponseDto } from '../dto/response/lecture.dto';

export class LectureMapper {
  static toDto(lecture: Lecture): LectureResponseDto {
    return plainToInstance(LectureResponseDto, lecture, {
      excludeExtraneousValues: true,
    });
  }
}
