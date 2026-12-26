import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { Lecture } from '../../prisma/generated/client';
import { OutboxService } from '../../../events/outbox.service';
import { StorageFacade } from '../../../storage/storage.facade';
import type { PlaybackUrl } from '@repo/backend/uploads-contract';
import type { CreateLectureDto } from '../../dto/request/create-lecture.dto';
import type { UpdateLectureDto } from '../../dto/request/update-lecture.dto';
import { CourseFilesService } from '../files/course-files.service';
import { LecturesRepository } from './lectures.repository';

@Injectable()
export class LecturesService {
  constructor(
    private readonly lecturesRepository: LecturesRepository,
    private readonly files: CourseFilesService,
    private readonly storage: StorageFacade,
    private readonly outbox: OutboxService,
  ) {}

  async create(
    place: { courseId: string; moduleId: string },
    callerId: string,
    dto: CreateLectureDto,
  ): Promise<Lecture> {
    const lecture = await this.storage.saving(async (claims) => {
      if (dto.video_id) {
        const owner = { userId: callerId, purpose: 'course' } as const;
        await claims.video(owner, dto.video_id);
      }
      return this.lecturesRepository.create(place.courseId, place.moduleId, {
        ...dto,
        images: await this.files.readImages(dto.content, {
          claims,
          userId: callerId,
          courseId: place.courseId,
        }),
      });
    });
    this.outbox.deliver();
    return lecture;
  }

  async findById(id: string): Promise<Lecture> {
    const lecture = await this.lecturesRepository.findById(id);
    if (!lecture) throw new AppException(ErrorCode.LECTURE_NOT_FOUND);
    return lecture;
  }

  async update(
    id: string,
    callerId: string,
    dto: UpdateLectureDto,
  ): Promise<Lecture> {
    const current = await this.findById(id);
    // A form sends back what it did not change, which may be another person's upload.
    const video_id =
      dto.video_id === current.video_id ? undefined : dto.video_id;

    const updated = await this.storage.saving(async (claims) => {
      if (video_id) {
        const owner = { userId: callerId, purpose: 'course' } as const;
        await claims.video(owner, video_id);
      }
      return this.lecturesRepository.update(current.course_id, id, {
        ...dto,
        video_id,
        images: await this.files.readImages(dto.content, {
          claims,
          userId: callerId,
          courseId: current.course_id,
        }),
      });
    });
    if (!updated) throw new AppException(ErrorCode.LECTURE_NOT_FOUND);
    this.outbox.deliver();
    return updated;
  }

  async delete(courseId: string, id: string): Promise<void> {
    const deleted = await this.lecturesRepository.delete(courseId, id);
    if (deleted === 0) throw new AppException(ErrorCode.LECTURE_NOT_FOUND);
    this.outbox.deliver();
  }

  async signVideo(id: string): Promise<PlaybackUrl> {
    const { video_id } = await this.findById(id);
    if (!video_id) throw new AppException(ErrorCode.VIDEO_NOT_FOUND);
    return this.storage.signPlaybackUrl(video_id);
  }
}
