import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@repo/backend/errors';
import { Auth } from '../../iam/decorators/auth.decorator';
import { ListCatalogueCoursesQueryDto } from '../dto/request/list-catalogue-courses.dto';
import { ListCatalogueQueryDto } from '../dto/request/list-catalogue.dto';
import { CatalogueAcademyDetailsResponseDto } from '../dto/response/catalogue-academy-details.dto';
import { CatalogueCourseDetailsResponseDto } from '../dto/response/catalogue-course-details.dto';
import { CatalogueTeacherResponseDto } from '../dto/response/catalogue-teacher.dto';
import { ListCatalogueAcademiesResponseDto } from '../dto/response/list-catalogue-academies.dto';
import { ListCatalogueCoursesResponseDto } from '../dto/response/list-catalogue-courses.dto';
import { ListCatalogueTeachersResponseDto } from '../dto/response/list-catalogue-teachers.dto';
import { CatalogueMapper } from '../mappers/catalogue.mapper';
import { CatalogueService } from '../modules/catalogue/catalogue.service';

@ApiTags('catalogue')
@ApiBadRequestResponse({
  type: ErrorResponseDto,
  description:
    '`VALIDATION_FAILED`, or `BAD_REQUEST`: an id that is not a UUID.',
})
@Controller('catalogue')
export class CatalogueController {
  constructor(private readonly catalogue: CatalogueService) {}

  @Get('courses')
  @Auth({ public: true })
  @ApiOperation({
    summary: 'Find published courses, newest first',
    description: '`search` matches the title and the description.',
  })
  @ApiOkResponse({ type: ListCatalogueCoursesResponseDto })
  async listCourses(
    @Query() query: ListCatalogueCoursesQueryDto,
  ): Promise<ListCatalogueCoursesResponseDto> {
    const page = await this.catalogue.listCourses(query);
    return CatalogueMapper.toCourseListDto(page);
  }

  @Get('courses/:courseId')
  @Auth({ public: true })
  @ApiOperation({ summary: 'Get the public page of a published course' })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiOkResponse({ type: CatalogueCourseDetailsResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`COURSE_NOT_FOUND`: also a draft, closed or deleted one.',
  })
  async getCourse(
    @Param('courseId', ParseUUIDPipe) id: string,
  ): Promise<CatalogueCourseDetailsResponseDto> {
    const course = await this.catalogue.findCourse(id);
    return CatalogueMapper.toCourseDto(course);
  }

  @Get('teachers')
  @Auth({ public: true })
  @ApiOperation({
    summary: 'Find teachers with a published course',
    description: '`search` matches the name.',
  })
  @ApiOkResponse({ type: ListCatalogueTeachersResponseDto })
  async listTeachers(
    @Query() query: ListCatalogueQueryDto,
  ): Promise<ListCatalogueTeachersResponseDto> {
    const page = await this.catalogue.listTeachers(query);
    return CatalogueMapper.toTeacherListDto(page);
  }

  @Get('teachers/:teacherId')
  @Auth({ public: true })
  @ApiOperation({
    summary: 'Get the public page of a teacher',
    description: 'Their courses: `GET /catalogue/courses?author_id=`.',
  })
  @ApiParam({ name: 'teacherId', format: 'uuid' })
  @ApiOkResponse({ type: CatalogueTeacherResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`USER_NOT_FOUND`: also one without a published course.',
  })
  async getTeacher(
    @Param('teacherId', ParseUUIDPipe) id: string,
  ): Promise<CatalogueTeacherResponseDto> {
    const teacher = await this.catalogue.findTeacher(id);
    return CatalogueMapper.toTeacherDto(teacher);
  }

  @Get('academies')
  @Auth({ public: true })
  @ApiOperation({
    summary: 'Find academies with a published course',
    description: '`search` matches the name.',
  })
  @ApiOkResponse({ type: ListCatalogueAcademiesResponseDto })
  async listAcademies(
    @Query() query: ListCatalogueQueryDto,
  ): Promise<ListCatalogueAcademiesResponseDto> {
    const page = await this.catalogue.listAcademies(query);
    return CatalogueMapper.toAcademyListDto(page);
  }

  @Get('academies/:academyId')
  @Auth({ public: true })
  @ApiOperation({
    summary: 'Get the public page of an academy',
    description: 'Its courses: `GET /catalogue/courses?academy_id=`.',
  })
  @ApiParam({ name: 'academyId', format: 'uuid' })
  @ApiOkResponse({ type: CatalogueAcademyDetailsResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`ACADEMY_NOT_FOUND`: also one without a published course.',
  })
  async getAcademy(
    @Param('academyId', ParseUUIDPipe) id: string,
  ): Promise<CatalogueAcademyDetailsResponseDto> {
    const academy = await this.catalogue.findAcademy(id);
    return CatalogueMapper.toAcademyDto(academy);
  }
}
