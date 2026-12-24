import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@repo/backend/errors';
import type { AcademyAccess } from '../../iam/access/access.types';
import { MEMBER_PERMISSIONS } from '../../iam/constants/permissions.constants';
import { AccessResource } from '../../iam/decorators/access-resource.decorator';
import { Auth } from '../../iam/decorators/auth.decorator';
import { CurrentUser } from '../../iam/decorators/current-user.decorator';
import type { RequestUser } from '../../iam/types/auth.types';
import { ListAcademyCoursesQueryDto } from '../dto/request/list-academy-courses.dto';
import { ListCoursesResponseDto } from '../dto/response/list-courses.dto';
import { CourseMapper } from '../mappers/course.mapper';
import { CoursesService } from '../modules/course/courses.service';

@ApiTags('courses')
@Controller('academies/:academyId/courses')
export class AcademyCoursesController {
  constructor(private readonly courses: CoursesService) {}

  @Get()
  @Auth({
    permissions: MEMBER_PERMISSIONS.ACADEMIES_READ_COURSES,
    access: { academies: { param: 'academyId' } },
  })
  @ApiOperation({
    summary: 'List the courses of an academy',
    description:
      'For its members. A teacher gets only the courses they wrote, whatever `author_id` says. An admin uses `GET /courses` with `academy_id`.',
  })
  @ApiParam({ name: 'academyId', format: 'uuid' })
  @ApiOkResponse({ type: ListCoursesResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Unknown academy.',
  })
  async list(
    @CurrentUser() user: RequestUser,
    @AccessResource('academies') access: AcademyAccess,
    @Query() query: ListAcademyCoursesQueryDto,
  ): Promise<ListCoursesResponseDto> {
    const page = await this.courses.listOfAcademy(access, user, query);
    return CourseMapper.toListDto(page);
  }
}
