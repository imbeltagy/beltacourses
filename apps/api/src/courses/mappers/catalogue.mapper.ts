import type { Paginated } from '@repo/backend/pagination';
import { plainToInstance } from 'class-transformer';
import { ListCatalogueCoursesResponseDto } from '../dto/response/list-catalogue-courses.dto';
import { CatalogueCourseDetailsResponseDto } from '../dto/response/catalogue-course-details.dto';
import { ListCatalogueTeachersResponseDto } from '../dto/response/list-catalogue-teachers.dto';
import { CatalogueTeacherResponseDto } from '../dto/response/catalogue-teacher.dto';
import { ListCatalogueAcademiesResponseDto } from '../dto/response/list-catalogue-academies.dto';
import { CatalogueAcademyDetailsResponseDto } from '../dto/response/catalogue-academy-details.dto';
import type {
  PublicAcademies,
  PublicAcademyDetails,
  PublicCourse,
  PublicCourseDetails,
  PublicTeacher,
  PublicTeachers,
} from '../types/catalogue.types';

const OPTIONS = { excludeExtraneousValues: true };

export class CatalogueMapper {
  static toCourseListDto(
    page: Paginated<PublicCourse>,
  ): ListCatalogueCoursesResponseDto {
    return plainToInstance(ListCatalogueCoursesResponseDto, page, OPTIONS);
  }

  static toCourseDto(
    course: PublicCourseDetails,
  ): CatalogueCourseDetailsResponseDto {
    return plainToInstance(CatalogueCourseDetailsResponseDto, course, OPTIONS);
  }

  static toTeacherListDto(
    page: PublicTeachers,
  ): ListCatalogueTeachersResponseDto {
    return plainToInstance(ListCatalogueTeachersResponseDto, page, OPTIONS);
  }

  static toTeacherDto(teacher: PublicTeacher): CatalogueTeacherResponseDto {
    return plainToInstance(CatalogueTeacherResponseDto, teacher, OPTIONS);
  }

  static toAcademyListDto(
    page: PublicAcademies,
  ): ListCatalogueAcademiesResponseDto {
    return plainToInstance(ListCatalogueAcademiesResponseDto, page, OPTIONS);
  }

  static toAcademyDto(
    academy: PublicAcademyDetails,
  ): CatalogueAcademyDetailsResponseDto {
    return plainToInstance(
      CatalogueAcademyDetailsResponseDto,
      academy,
      OPTIONS,
    );
  }
}
