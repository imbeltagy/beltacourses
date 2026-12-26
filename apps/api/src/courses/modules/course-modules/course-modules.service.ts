import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { CourseModule } from '../../prisma/generated/client';
import { OutboxService } from '../../../events/outbox.service';
import type { CreateCourseModuleDto } from '../../dto/request/create-course-module.dto';
import type { UpdateCourseModuleDto } from '../../dto/request/update-course-module.dto';
import type { OutlineOrder } from '../../types/courses.types';
import { CourseModulesRepository } from './course-modules.repository';

@Injectable()
export class CourseModulesService {
  constructor(
    private readonly modulesRepository: CourseModulesRepository,
    private readonly outbox: OutboxService,
  ) {}

  create(courseId: string, dto: CreateCourseModuleDto): Promise<CourseModule> {
    return this.modulesRepository.create(courseId, {
      title: dto.title,
      description: dto.description,
    });
  }

  async update(id: string, dto: UpdateCourseModuleDto): Promise<CourseModule> {
    const updated = await this.modulesRepository.update(id, {
      title: dto.title,
      description: dto.description,
    });
    if (!updated) throw new AppException(ErrorCode.COURSE_MODULE_NOT_FOUND);
    return updated;
  }

  async delete(courseId: string, id: string): Promise<void> {
    const deleted = await this.modulesRepository.delete(courseId, id);
    if (deleted === 0) {
      throw new AppException(ErrorCode.COURSE_MODULE_NOT_FOUND);
    }
    this.outbox.deliver();
  }

  async reorder(courseId: string, order: OutlineOrder): Promise<void> {
    const saved = await this.modulesRepository.reorder(courseId, order);
    if (!saved) throw new AppException(ErrorCode.COURSE_OUTLINE_CHANGED);
  }
}
