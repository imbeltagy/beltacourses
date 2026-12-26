import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Patch,
  Post,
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
import type { CourseAccess } from '../access/course-access.types';
import { PERMISSIONS } from '../../iam/constants/permissions.constants';
import { AccessResource } from '../../iam/decorators/access-resource.decorator';
import { Auth } from '../../iam/decorators/auth.decorator';
import { CurrentUser } from '../../iam/decorators/current-user.decorator';
import type { RequestUser } from '../../iam/types/auth.types';
import { CreateLectureDto } from '../dto/request/create-lecture.dto';
import { UpdateLectureDto } from '../dto/request/update-lecture.dto';
import { LectureResponseDto } from '../dto/response/lecture.dto';
import { PlaybackUrlResponseDto } from '../dto/response/playback-url.dto';
import { CourseMapper } from '../mappers/course.mapper';
import { LectureMapper } from '../mappers/lecture.mapper';
import { LecturesService } from '../modules/lectures/lectures.service';

const INVALID_BODY =
  '`VALIDATION_FAILED`, or `INVALID_CONTENT_IMAGE`: the content has an image that is neither an upload of the caller nor in another text of the course.';
const FILE_ALREADY_USED =
  '`FILE_ALREADY_USED`: another lecture or course has this video.';
const UNSUPPORTED_FILE_TYPE = '`UNSUPPORTED_FILE_TYPE`: not a video.';

@ApiTags('lectures')
@Controller()
export class LecturesController {
  constructor(private readonly lectures: LecturesService) {}

  @Post('modules/:moduleId/lectures')
  @Auth({
    permissions: PERMISSIONS.COURSES_UPDATE,
    access: { courses: { param: 'moduleId', of: 'module' } },
  })
  @ApiOperation({ summary: 'Add a lecture at the end of a module' })
  @ApiParam({ name: 'moduleId', format: 'uuid' })
  @ApiCreatedResponse({ type: LectureResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: INVALID_BODY })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description:
      '`COURSE_MODULE_NOT_FOUND`, or `FILE_NOT_FOUND`: not an upload of the caller.',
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
    @AccessResource('courses') { course }: CourseAccess,
    @Param('moduleId') moduleId: string,
    @Body() dto: CreateLectureDto,
  ): Promise<LectureResponseDto> {
    const lecture = await this.lectures.create(
      { courseId: course.id, moduleId },
      user.id,
      dto,
    );
    return LectureMapper.toDto(lecture);
  }

  @Get('lectures/:lectureId')
  @Auth({
    public: true,
    permissions: PERMISSIONS.COURSES_READ_CONTENT,
    access: { courses: { param: 'lectureId', of: 'lecture' } },
  })
  @ApiOperation({
    summary: 'Get a lecture with its content',
    description: 'A demo lecture of a published course needs no token.',
  })
  @ApiParam({ name: 'lectureId', format: 'uuid' })
  @ApiOkResponse({ type: LectureResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`LECTURE_NOT_FOUND`',
  })
  async getById(@Param('lectureId') id: string): Promise<LectureResponseDto> {
    const lecture = await this.lectures.findById(id);
    return LectureMapper.toDto(lecture);
  }

  @Get('lectures/:lectureId/video')
  @Header('Cache-Control', 'no-store')
  @Auth({
    public: true,
    permissions: PERMISSIONS.COURSES_READ_CONTENT,
    access: { courses: { param: 'lectureId', of: 'lecture' } },
  })
  @ApiOperation({
    summary: 'Get a short-lived URL of the video',
    description: 'A demo lecture of a published course needs no token.',
  })
  @ApiParam({ name: 'lectureId', format: 'uuid' })
  @ApiOkResponse({ type: PlaybackUrlResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`LECTURE_NOT_FOUND`, or `VIDEO_NOT_FOUND`: it has none.',
  })
  async getVideo(
    @Param('lectureId') id: string,
  ): Promise<PlaybackUrlResponseDto> {
    const playback = await this.lectures.signVideo(id);
    return CourseMapper.toPlaybackUrlDto(playback);
  }

  @Patch('lectures/:lectureId')
  @Auth({
    permissions: PERMISSIONS.COURSES_UPDATE,
    access: { courses: { param: 'lectureId', of: 'lecture' } },
  })
  @ApiOperation({
    summary: 'Update a lecture',
    description: '`PUT /courses/{courseId}/outline` moves it.',
  })
  @ApiParam({ name: 'lectureId', format: 'uuid' })
  @ApiOkResponse({ type: LectureResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: INVALID_BODY })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description:
      '`LECTURE_NOT_FOUND`, or `FILE_NOT_FOUND`: not an upload of the caller.',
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
    @Param('lectureId') id: string,
    @Body() dto: UpdateLectureDto,
  ): Promise<LectureResponseDto> {
    const lecture = await this.lectures.update(id, user.id, dto);
    return LectureMapper.toDto(lecture);
  }

  @Delete('lectures/:lectureId')
  @HttpCode(204)
  @Auth({
    permissions: PERMISSIONS.COURSES_UPDATE,
    access: { courses: { param: 'lectureId', of: 'lecture' } },
  })
  @ApiOperation({ summary: 'Delete a lecture' })
  @ApiParam({ name: 'lectureId', format: 'uuid' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`LECTURE_NOT_FOUND`',
  })
  delete(
    @AccessResource('courses') { course }: CourseAccess,
    @Param('lectureId') id: string,
  ): Promise<void> {
    return this.lectures.delete(course.id, id);
  }
}
