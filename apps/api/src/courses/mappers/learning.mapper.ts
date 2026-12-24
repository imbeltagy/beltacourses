import type { Paginated } from '@repo/backend/pagination';
import { plainToInstance } from 'class-transformer';
import { CourseProgressResponseDto } from '../dto/response/course-progress.dto';
import { CourseViewerResponseDto } from '../dto/response/course-viewer.dto';
import { ListMyCoursesResponseDto } from '../dto/response/list-my-courses.dto';
import { SavedCourseIdsResponseDto } from '../dto/response/saved-course-ids.dto';
import type { CourseViewer, OwnedCourseRow } from '../types/learning.types';
import type { Progress } from '../utils/progress.util';

const OPTIONS = { excludeExtraneousValues: true };

export class LearningMapper {
  static toViewerDto(viewer: CourseViewer): CourseViewerResponseDto {
    return plainToInstance(CourseViewerResponseDto, viewer, OPTIONS);
  }

  static toSavedIdsDto(course_ids: string[]): SavedCourseIdsResponseDto {
    return plainToInstance(SavedCourseIdsResponseDto, { course_ids }, OPTIONS);
  }

  static toMyListDto(
    page: Paginated<OwnedCourseRow>,
  ): ListMyCoursesResponseDto {
    return plainToInstance(ListMyCoursesResponseDto, page, OPTIONS);
  }

  static toProgressDto(progress: Progress): CourseProgressResponseDto {
    return plainToInstance(CourseProgressResponseDto, progress, OPTIONS);
  }
}
