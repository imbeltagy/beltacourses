import type { Paginated } from '@repo/backend/pagination';
import type { CourseModule } from '../prisma/generated/client';
import { plainToInstance } from 'class-transformer';
import type { Permission } from '../../iam/constants/permissions.constants';
import type { PlaybackUrl } from '@repo/backend/uploads-contract';
import { CourseDetailsResponseDto } from '../dto/response/course-details.dto';
import { CourseModuleResponseDto } from '../dto/response/course-module.dto';
import { CourseResponseDto } from '../dto/response/course.dto';
import { ListCoursesResponseDto } from '../dto/response/list-courses.dto';
import { PlaybackUrlResponseDto } from '../dto/response/playback-url.dto';
import type {
  CourseDetails,
  CourseWithNames,
  ListedCourse,
  PublishState,
} from '../types/courses.types';

const OPTIONS = { excludeExtraneousValues: true };

export class CourseMapper {
  static toDto(course: CourseWithNames): CourseResponseDto {
    return plainToInstance(CourseResponseDto, course, OPTIONS);
  }

  static toDetailsDto(
    course: CourseDetails,
    permissions: Permission[],
    publishState: PublishState,
  ): CourseDetailsResponseDto {
    return plainToInstance(
      CourseDetailsResponseDto,
      { ...course, ...publishState, permissions },
      OPTIONS,
    );
  }

  static toListDto(page: Paginated<ListedCourse>): ListCoursesResponseDto {
    return plainToInstance(ListCoursesResponseDto, page, OPTIONS);
  }

  static toModuleDto(module: CourseModule): CourseModuleResponseDto {
    return plainToInstance(CourseModuleResponseDto, module, OPTIONS);
  }

  static toPlaybackUrlDto(playback: PlaybackUrl): PlaybackUrlResponseDto {
    return plainToInstance(PlaybackUrlResponseDto, playback, OPTIONS);
  }
}
