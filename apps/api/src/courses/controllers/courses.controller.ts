import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnsupportedMediaTypeResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@repo/backend/errors';
import { Role } from '../../iam/prisma/generated/enums';
import type { AcademyAccess } from '../../iam/access/access.types';
import type { CourseAccess } from '../access/course-access.types';
import { heldCoursePermissions } from '../access/course.policy';
import {
  CLIENT_ROLES,
  MODERATOR_ROLES,
} from '../../iam/constants/auth.constants';
import {
  MEMBER_PERMISSIONS,
  PERMISSIONS,
} from '../../iam/constants/permissions.constants';
import { AccessResource } from '../../iam/decorators/access-resource.decorator';
import { Auth } from '../../iam/decorators/auth.decorator';
import { CurrentUser } from '../../iam/decorators/current-user.decorator';
import type { RequestUser } from '../../iam/types/auth.types';
import { CreateCourseDto } from '../dto/request/create-course.dto';
import { ListCoursesQueryDto } from '../dto/request/list-courses.dto';
import { SetCoursePriceDto } from '../dto/request/set-course-price.dto';
import { UpdateCourseDto } from '../dto/request/update-course.dto';
import { CourseDetailsResponseDto } from '../dto/response/course-details.dto';
import { CourseResponseDto } from '../dto/response/course.dto';
import { ListCoursesResponseDto } from '../dto/response/list-courses.dto';
import { PlaybackUrlResponseDto } from '../dto/response/playback-url.dto';
import { CourseMapper } from '../mappers/course.mapper';
import { CoursesService } from '../modules/course/courses.service';
import { PublishingService } from '../modules/publishing/publishing.service';

const INVALID_BODY =
  '`VALIDATION_FAILED`, or `INVALID_CONTENT_IMAGE`: the introduction has an image that is not an upload of the caller.';
const FILE_ALREADY_USED =
  '`FILE_ALREADY_USED`: another course or lecture has this thumbnail or video.';
const UNSUPPORTED_FILE_TYPE =
  '`UNSUPPORTED_FILE_TYPE`: the thumbnail is not an image, or the video is not a video.';

@ApiTags('courses')
@Controller('courses')
export class CoursesController {
  constructor(
    private readonly courses: CoursesService,
    private readonly publishing: PublishingService,
  ) {}

  @Post()
  @Auth({
    permissions: MEMBER_PERMISSIONS.ACADEMIES_CREATE_COURSE,
    access: { academies: { body: 'academy_id', otherwise: Role.teacher } },
  })
  @ApiOperation({
    summary: 'Create a draft course',
    description:
      "For a member of the academy in `academy_id`, or for a teacher when it is left out. An academy's owner and moderators do not become the author.",
  })
  @ApiCreatedResponse({ type: CourseResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: INVALID_BODY })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description:
      '`ACADEMY_NOT_FOUND`, or `FILE_NOT_FOUND`: not an upload of the caller.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: FILE_ALREADY_USED,
  })
  @ApiUnsupportedMediaTypeResponse({
    type: ErrorResponseDto,
    description: UNSUPPORTED_FILE_TYPE,
  })
  async create(
    @CurrentUser() user: RequestUser,
    @AccessResource('academies') academy: AcademyAccess | null,
    @Body() dto: CreateCourseDto,
  ): Promise<CourseResponseDto> {
    const course = await this.courses.create(user.id, dto, academy);
    return CourseMapper.toDto(course);
  }

  @Get()
  @Auth({ roles: MODERATOR_ROLES, permissions: PERMISSIONS.COURSES_READ })
  @ApiOperation({ summary: 'List every course (admins only)' })
  @ApiOkResponse({ type: ListCoursesResponseDto })
  async list(
    @CurrentUser() user: RequestUser,
    @Query() query: ListCoursesQueryDto,
  ): Promise<ListCoursesResponseDto> {
    const page = await this.courses.list(user, query);
    return CourseMapper.toListDto(page);
  }

  // Declared before `:courseId`, which would match `mine` too.
  @Get('mine')
  @Auth({ roles: CLIENT_ROLES })
  @ApiOperation({
    summary: 'List the courses the caller wrote',
    description:
      'Their own, and those for an academy, also one they have left.',
  })
  @ApiOkResponse({ type: ListCoursesResponseDto })
  async listMine(
    @CurrentUser() user: RequestUser,
    @Query() query: ListCoursesQueryDto,
  ): Promise<ListCoursesResponseDto> {
    const page = await this.courses.listWrittenBy(user, query);
    return CourseMapper.toListDto(page);
  }

  @Get(':courseId')
  @Auth({
    permissions: PERMISSIONS.COURSES_READ,
    access: { courses: { param: 'courseId' } },
  })
  @ApiOperation({
    summary: 'Get a course to manage it',
    description:
      'With its modules and lectures, without the content of the lectures.',
  })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiOkResponse({ type: CourseDetailsResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown id.' })
  async getById(
    @CurrentUser() user: RequestUser,
    @AccessResource('courses') access: CourseAccess,
  ): Promise<CourseDetailsResponseDto> {
    const course = await this.courses.findDetails(access.course.id);
    return CourseMapper.toDetailsDto(
      course,
      heldCoursePermissions(access, user),
      await this.publishing.findPublishState(access.course),
    );
  }

  @Patch(':courseId')
  @Auth({
    permissions: PERMISSIONS.COURSES_UPDATE,
    access: { courses: { param: 'courseId' } },
  })
  @ApiOperation({ summary: 'Update the details of a course' })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiOkResponse({ type: CourseResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: INVALID_BODY })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description:
      '`COURSE_NOT_FOUND`, or `FILE_NOT_FOUND`: not an upload of the caller.',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: FILE_ALREADY_USED,
  })
  @ApiUnsupportedMediaTypeResponse({
    type: ErrorResponseDto,
    description: UNSUPPORTED_FILE_TYPE,
  })
  async update(
    @CurrentUser() user: RequestUser,
    @AccessResource('courses') { course }: CourseAccess,
    @Body() dto: UpdateCourseDto,
  ): Promise<CourseResponseDto> {
    const updated = await this.courses.update(course, user.id, dto);
    return CourseMapper.toDto(updated);
  }

  @Put(':courseId/price')
  @HttpCode(204)
  @Auth({
    permissions: PERMISSIONS.COURSES_SET_PRICE,
    access: { courses: { param: 'courseId' } },
  })
  @ApiOperation({
    summary: 'Set the price of a course',
    description: "Not for the writer of an academy's course.",
  })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown id.' })
  setPrice(
    @AccessResource('courses') { course }: CourseAccess,
    @Body() dto: SetCoursePriceDto,
  ): Promise<void> {
    return this.courses.setPrice(course.id, dto.price_cents);
  }

  @Post(':courseId/publish')
  @HttpCode(204)
  @Auth({
    permissions: PERMISSIONS.COURSES_PUBLISH,
    access: { courses: { param: 'courseId' } },
  })
  @ApiOperation({
    summary: 'Publish a draft',
    description:
      '`missing_to_publish` of `GET /courses/{courseId}` says what it still needs.',
  })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown id.' })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      '`COURSE_NOT_PUBLISHABLE`, or `COURSE_STATUS_CONFLICT`: it is not a draft.',
  })
  publish(@AccessResource('courses') { course }: CourseAccess): Promise<void> {
    return this.publishing.publish(course);
  }

  @Delete(':courseId/publish')
  @HttpCode(204)
  @Auth({
    permissions: PERMISSIONS.COURSES_PUBLISH,
    access: { courses: { param: 'courseId' } },
  })
  @ApiOperation({ summary: 'Take a published course back to draft' })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown id.' })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: '`COURSE_STATUS_CONFLICT`: it is not published.',
  })
  unpublish(
    @AccessResource('courses') { course }: CourseAccess,
  ): Promise<void> {
    return this.publishing.unpublish(course.id);
  }

  @Post(':courseId/close')
  @HttpCode(204)
  @Auth({
    permissions: PERMISSIONS.COURSES_CLOSE,
    access: { courses: { param: 'courseId' } },
  })
  @ApiOperation({
    summary: 'Close a published course',
    description: 'It leaves the catalogue. It cannot be reopened.',
  })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown id.' })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: '`COURSE_STATUS_CONFLICT`: it is not published.',
  })
  close(@AccessResource('courses') { course }: CourseAccess): Promise<void> {
    return this.publishing.close(course.id);
  }

  @Delete(':courseId')
  @HttpCode(204)
  @Auth({
    permissions: PERMISSIONS.COURSES_DELETE,
    access: { courses: { param: 'courseId' } },
  })
  @ApiOperation({ summary: 'Delete a course' })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown id.' })
  delete(@AccessResource('courses') { course }: CourseAccess): Promise<void> {
    return this.courses.softDelete(course.id);
  }

  @Get(':courseId/intro-video')
  @Header('Cache-Control', 'no-store')
  @Auth({
    public: true,
    permissions: PERMISSIONS.COURSES_READ_CONTENT,
    access: { courses: { param: 'courseId' } },
  })
  @ApiOperation({
    summary: 'Get a short-lived URL of the intro video',
    description: 'No token is needed for a published course.',
  })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiOkResponse({ type: PlaybackUrlResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`COURSE_NOT_FOUND`, or `VIDEO_NOT_FOUND`: it has none.',
  })
  async getIntroVideo(
    @AccessResource('courses') { course }: CourseAccess,
  ): Promise<PlaybackUrlResponseDto> {
    const playback = await this.courses.signIntroVideo(course);
    return CourseMapper.toPlaybackUrlDto(playback);
  }
}
