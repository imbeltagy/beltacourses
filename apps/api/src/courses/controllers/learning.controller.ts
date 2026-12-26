import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@repo/backend/errors';
import { Role } from '../../iam/prisma/generated/enums';
import type { CourseAccess } from '../access/course-access.types';
import { CLIENT_ROLES } from '../../iam/constants/auth.constants';
import { PERMISSIONS } from '../../iam/constants/permissions.constants';
import { AccessResource } from '../../iam/decorators/access-resource.decorator';
import { Auth } from '../../iam/decorators/auth.decorator';
import { CurrentUser } from '../../iam/decorators/current-user.decorator';
import type { RequestUser } from '../../iam/types/auth.types';
import { CoursesFacade } from '../courses.facade';
import { ListLearnerCoursesQueryDto } from '../dto/request/list-learner-courses.dto';
import { CourseProgressResponseDto } from '../dto/response/course-progress.dto';
import { CourseViewerResponseDto } from '../dto/response/course-viewer.dto';
import { ListCatalogueCoursesResponseDto } from '../dto/response/list-catalogue-courses.dto';
import { ListMyCoursesResponseDto } from '../dto/response/list-my-courses.dto';
import { SavedCourseIdsResponseDto } from '../dto/response/saved-course-ids.dto';
import { CatalogueMapper } from '../mappers/catalogue.mapper';
import { LearningMapper } from '../mappers/learning.mapper';
import { OwnedCoursesService } from '../modules/owned/owned-courses.service';
import { ProgressService } from '../modules/progress/progress.service';
import { SavedCoursesService } from '../modules/saved/saved-courses.service';

/** Saving a course and reading one's own state need no confirmed email (story 036). */
const ANY_LEARNER = {
  roles: CLIENT_ROLES,
  ignore_email_confirmation: [Role.student, Role.teacher],
} as const;

const OF_COURSE = {
  permissions: PERMISSIONS.COURSES_READ_CONTENT,
  access: { courses: { param: 'courseId' } },
} as const;

const OF_LECTURE = {
  permissions: PERMISSIONS.COURSES_READ_CONTENT,
  access: { courses: { param: 'lectureId', of: 'lecture' } },
} as const;

/** What a person does with the courses of others: save, buy (see purchases) and study. */
@ApiTags('learning')
@Controller()
export class LearningController {
  constructor(
    private readonly courses: CoursesFacade,
    private readonly saved: SavedCoursesService,
    private readonly owned: OwnedCoursesService,
    private readonly progress: ProgressService,
  ) {}

  @Get('courses/:courseId/viewer')
  @Auth(ANY_LEARNER)
  @ApiOperation({
    summary: 'What the caller has to do with a course: saved, bought, owned',
  })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiOkResponse({ type: CourseViewerResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`COURSE_NOT_FOUND`',
  })
  async getViewer(
    @CurrentUser() user: RequestUser,
    @Param('courseId', ParseUUIDPipe) courseId: string,
  ): Promise<CourseViewerResponseDto> {
    const viewer = await this.courses.findViewer(courseId, user.id);
    return LearningMapper.toViewerDto(viewer);
  }

  @Get('saved-courses')
  @Auth(ANY_LEARNER)
  @ApiOperation({
    summary: 'List the saved courses that are published',
    description: 'The last saved first. `search` matches the title.',
  })
  @ApiOkResponse({ type: ListCatalogueCoursesResponseDto })
  async listSaved(
    @CurrentUser() user: RequestUser,
    @Query() query: ListLearnerCoursesQueryDto,
  ): Promise<ListCatalogueCoursesResponseDto> {
    const page = await this.saved.list(user.id, query);
    return CatalogueMapper.toCourseListDto(page);
  }

  @Get('saved-courses/ids')
  @Auth(ANY_LEARNER)
  @ApiOperation({
    summary: 'Get the ids of all saved courses that are published',
  })
  @ApiOkResponse({ type: SavedCourseIdsResponseDto })
  async findSavedIds(
    @CurrentUser() user: RequestUser,
  ): Promise<SavedCourseIdsResponseDto> {
    const ids = await this.saved.findIds(user.id);
    return LearningMapper.toSavedIdsDto(ids);
  }

  @Put('saved-courses/:courseId')
  @HttpCode(204)
  @Auth(ANY_LEARNER)
  @ApiOperation({ summary: 'Save a published course' })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`COURSE_NOT_FOUND`: also a draft or closed one.',
  })
  save(
    @CurrentUser() user: RequestUser,
    @Param('courseId', ParseUUIDPipe) courseId: string,
  ): Promise<void> {
    return this.saved.add(user.id, courseId);
  }

  @Delete('saved-courses/:courseId')
  @HttpCode(204)
  @Auth(ANY_LEARNER)
  @ApiOperation({ summary: 'Remove a course from the saved list' })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiNoContentResponse()
  unsave(
    @CurrentUser() user: RequestUser,
    @Param('courseId', ParseUUIDPipe) courseId: string,
  ): Promise<void> {
    return this.saved.remove(user.id, courseId);
  }

  @Get('my-courses')
  @Auth({ roles: CLIENT_ROLES })
  @ApiOperation({
    summary: 'List the courses the caller bought, with their progress',
    description: 'The last bought first. `search` matches the title.',
  })
  @ApiOkResponse({ type: ListMyCoursesResponseDto })
  async listOwned(
    @CurrentUser() user: RequestUser,
    @Query() query: ListLearnerCoursesQueryDto,
  ): Promise<ListMyCoursesResponseDto> {
    const page = await this.owned.list(user.id, query);
    return LearningMapper.toMyListDto(page);
  }

  @Get('courses/:courseId/progress')
  @Auth(OF_COURSE)
  @ApiOperation({
    summary: 'Get the progress in a bought course',
    description: '`FORBIDDEN` for a caller who does not own it.',
  })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiOkResponse({ type: CourseProgressResponseDto })
  async getProgress(
    @CurrentUser() user: RequestUser,
    @AccessResource('courses') { course }: CourseAccess,
  ): Promise<CourseProgressResponseDto> {
    const progress = await this.progress.findForOwner(user.id, course.id);
    return LearningMapper.toProgressDto(progress);
  }

  @Put('lectures/:lectureId/completion')
  @Auth(OF_LECTURE)
  @ApiOperation({
    summary: 'Mark a lecture completed, which opens the next one',
    description: '`FORBIDDEN` for a locked lecture or a course not owned.',
  })
  @ApiParam({ name: 'lectureId', format: 'uuid' })
  @ApiOkResponse({ type: CourseProgressResponseDto })
  async complete(
    @CurrentUser() user: RequestUser,
    @AccessResource('courses') { course }: CourseAccess,
    @Param('lectureId') lectureId: string,
  ): Promise<CourseProgressResponseDto> {
    const progress = await this.progress.complete(
      user.id,
      course.id,
      lectureId,
    );
    return LearningMapper.toProgressDto(progress);
  }

  @Delete('lectures/:lectureId/completion')
  @Auth(OF_LECTURE)
  @ApiOperation({
    summary: 'Undo a completion',
    description: 'Lectures already opened stay open.',
  })
  @ApiParam({ name: 'lectureId', format: 'uuid' })
  @ApiOkResponse({ type: CourseProgressResponseDto })
  async undo(
    @CurrentUser() user: RequestUser,
    @AccessResource('courses') { course }: CourseAccess,
    @Param('lectureId') lectureId: string,
  ): Promise<CourseProgressResponseDto> {
    const progress = await this.progress.undo(user.id, course.id, lectureId);
    return LearningMapper.toProgressDto(progress);
  }
}
