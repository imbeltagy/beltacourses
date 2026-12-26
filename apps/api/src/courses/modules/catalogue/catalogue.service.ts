import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { Paginated } from '@repo/backend/pagination';
import { AcademiesFacade } from '../../../iam/academies.facade';
import { IamFacade } from '../../../iam/iam.facade';
import type { ListCatalogueCoursesQueryDto } from '../../dto/request/list-catalogue-courses.dto';
import type { ListCatalogueQueryDto } from '../../dto/request/list-catalogue.dto';
import type {
  PublicAcademies,
  PublicAcademyDetails,
  PublicCourse,
  PublicCourseDetails,
  PublicTeacher,
  PublicTeachers,
} from '../../types/catalogue.types';
import { toCourseCard } from '../../utils/course-card.util';
import { CourseNamesService } from '../course/course-names.service';
import { CatalogueRepository } from './catalogue.repository';

/** What anyone may find without an account. */
@Injectable()
export class CatalogueService {
  constructor(
    private readonly catalogueRepository: CatalogueRepository,
    private readonly names: CourseNamesService,
    private readonly iam: IamFacade,
    private readonly academies: AcademiesFacade,
  ) {}

  async listCourses(
    query: ListCatalogueCoursesQueryDto,
  ): Promise<Paginated<PublicCourse>> {
    const { items, total } = await this.catalogueRepository.findCourses(query);
    const namesOf = await this.names.loadFor(items);
    return {
      data: items.map((course) => ({
        ...toCourseCard(course),
        ...namesOf(course),
      })),
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  async findCourse(id: string): Promise<PublicCourseDetails> {
    const course = await this.catalogueRepository.findCourse(id);
    if (!course) throw new AppException(ErrorCode.COURSE_NOT_FOUND);
    const namesOf = await this.names.loadFor([course]);
    return { ...toCourseCard(course), ...namesOf(course) };
  }

  async listTeachers(query: ListCatalogueQueryDto): Promise<PublicTeachers> {
    const counts = await this.catalogueRepository.countByAuthor();
    const page = await this.iam.listPublicProfiles([...counts.keys()], query);
    return {
      ...page,
      data: page.data.map((teacher) => ({
        ...teacher,
        courses_count: counts.get(teacher.id) ?? 0,
      })),
    };
  }

  async findTeacher(id: string): Promise<PublicTeacher> {
    const count = (await this.catalogueRepository.countByAuthor(id)).get(id);
    const [teacher] = count ? await this.iam.findPublicProfiles([id]) : [];
    if (!count || !teacher) throw new AppException(ErrorCode.USER_NOT_FOUND);
    return { ...teacher, courses_count: count };
  }

  async listAcademies(query: ListCatalogueQueryDto): Promise<PublicAcademies> {
    const counts = await this.catalogueRepository.countByAcademy();
    const page = await this.academies.listPublic([...counts.keys()], query);
    return {
      ...page,
      data: page.data.map((academy) => ({
        ...academy,
        courses_count: counts.get(academy.id) ?? 0,
      })),
    };
  }

  async findAcademy(id: string): Promise<PublicAcademyDetails> {
    const count = (await this.catalogueRepository.countByAcademy(id)).get(id);
    const academy = count ? await this.academies.findById(id) : null;
    if (!count || !academy) {
      throw new AppException(ErrorCode.ACADEMY_NOT_FOUND);
    }

    const authors = await this.catalogueRepository.findAuthorIds(id);
    // A teacher who left or was removed is not one of the academy's teachers any more.
    const members = await this.academies.findActiveMemberIds(id, authors);
    return {
      ...academy,
      courses_count: count,
      teachers: await this.iam.findPublicProfiles(members),
    };
  }
}
