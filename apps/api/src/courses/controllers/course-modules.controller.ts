import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@repo/backend/errors';
import type { CourseAccess } from '../access/course-access.types';
import { PERMISSIONS } from '../../iam/constants/permissions.constants';
import { AccessResource } from '../../iam/decorators/access-resource.decorator';
import { Auth } from '../../iam/decorators/auth.decorator';
import { CreateCourseModuleDto } from '../dto/request/create-course-module.dto';
import { ReorderCourseDto } from '../dto/request/reorder-course.dto';
import { UpdateCourseModuleDto } from '../dto/request/update-course-module.dto';
import { CourseModuleResponseDto } from '../dto/response/course-module.dto';
import { CourseMapper } from '../mappers/course.mapper';
import { CourseModulesService } from '../modules/course-modules/course-modules.service';

@ApiTags('course modules')
@Controller()
export class CourseModulesController {
  constructor(private readonly modules: CourseModulesService) {}

  @Post('courses/:courseId/modules')
  @Auth({
    permissions: PERMISSIONS.COURSES_UPDATE,
    access: { courses: { param: 'courseId' } },
  })
  @ApiOperation({ summary: 'Add a module at the end of a course' })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiCreatedResponse({ type: CourseModuleResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`COURSE_NOT_FOUND`',
  })
  async create(
    @AccessResource('courses') { course }: CourseAccess,
    @Body() dto: CreateCourseModuleDto,
  ): Promise<CourseModuleResponseDto> {
    const module = await this.modules.create(course.id, dto);
    return CourseMapper.toModuleDto(module);
  }

  @Put('courses/:courseId/outline')
  @HttpCode(204)
  @Auth({
    permissions: PERMISSIONS.COURSES_UPDATE,
    access: { courses: { param: 'courseId' } },
  })
  @ApiOperation({
    summary: 'Reorder the modules and lectures of a course',
    description:
      'Also moves lectures between modules. The body holds every module and lecture once.',
  })
  @ApiParam({ name: 'courseId', format: 'uuid' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`COURSE_NOT_FOUND`',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      '`COURSE_OUTLINE_CHANGED`: a module or lecture is missing, repeated or unknown, for example because someone just added or deleted one.',
  })
  reorder(
    @AccessResource('courses') { course }: CourseAccess,
    @Body() dto: ReorderCourseDto,
  ): Promise<void> {
    return this.modules.reorder(course.id, dto.modules);
  }

  @Patch('modules/:moduleId')
  @Auth({
    permissions: PERMISSIONS.COURSES_UPDATE,
    access: { courses: { param: 'moduleId', of: 'module' } },
  })
  @ApiOperation({ summary: 'Update a module' })
  @ApiParam({ name: 'moduleId', format: 'uuid' })
  @ApiOkResponse({ type: CourseModuleResponseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`COURSE_MODULE_NOT_FOUND`',
  })
  async update(
    @Param('moduleId') id: string,
    @Body() dto: UpdateCourseModuleDto,
  ): Promise<CourseModuleResponseDto> {
    const module = await this.modules.update(id, dto);
    return CourseMapper.toModuleDto(module);
  }

  @Delete('modules/:moduleId')
  @HttpCode(204)
  @Auth({
    permissions: PERMISSIONS.COURSES_UPDATE,
    access: { courses: { param: 'moduleId', of: 'module' } },
  })
  @ApiOperation({ summary: 'Delete a module and its lectures' })
  @ApiParam({ name: 'moduleId', format: 'uuid' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: '`COURSE_MODULE_NOT_FOUND`',
  })
  delete(
    @AccessResource('courses') { course }: CourseAccess,
    @Param('moduleId') id: string,
  ): Promise<void> {
    return this.modules.delete(course.id, id);
  }
}
