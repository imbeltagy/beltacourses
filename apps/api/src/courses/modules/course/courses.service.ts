import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { Paginated } from '@repo/backend/pagination';
import { AcademyRole } from '@repo/db';
import { OutboxService } from '../../../events/outbox.service';
import type {
  AcademyAccess,
  CourseSummary,
} from '../../../iam/access/access.types';
import { StorageFacade } from '../../../storage/storage.facade';
import type { PlaybackUrl } from '../../../storage/storage.types';
import type { CreateCourseDto } from '../../dto/request/create-course.dto';
import type { ListAcademyCoursesQueryDto } from '../../dto/request/list-academy-courses.dto';
import type { ListCoursesQueryDto } from '../../dto/request/list-courses.dto';
import type { UpdateCourseDto } from '../../dto/request/update-course.dto';
import type { CourseDetails, CourseWithNames } from '../../types/courses.types';
import { CourseFilesService } from '../files/course-files.service';
import { CourseNamesService } from './course-names.service';
import { CoursesRepository } from './courses.repository';

@Injectable()
export class CoursesService {
  constructor(
    private readonly coursesRepository: CoursesRepository,
    private readonly files: CourseFilesService,
    private readonly names: CourseNamesService,
    private readonly storage: StorageFacade,
    private readonly outbox: OutboxService,
  ) {}

  /** Without an academy, the course is the caller's own. */
  async create(
    callerId: string,
    dto: CreateCourseDto,
    access: AcademyAccess | null,
  ): Promise<CourseWithNames> {
    const thumbnail = await this.files.findThumbnail(
      dto.thumbnail_id,
      callerId,
    );
    if (dto.intro_video_id) {
      await this.files.assertVideo(dto.intro_video_id, callerId);
    }

    // The academy's staff write for the academy, not in their own name.
    const isWriter = !access || access.role === AcademyRole.teacher;
    const course = await this.coursesRepository.create({
      title: dto.title,
      description: dto.description,
      introduction: dto.introduction,
      intro_video_id: dto.intro_video_id,
      thumbnail,
      images: await this.readImages(dto.introduction, callerId),
      author_id: isWriter ? callerId : null,
      academy_id: access?.academy.id ?? null,
    });
    this.outbox.deliver();
    return this.addNames(course);
  }

  async findDetails(id: string): Promise<CourseDetails> {
    const course = await this.coursesRepository.findWithOutline(id);
    if (!course) throw new AppException(ErrorCode.COURSE_NOT_FOUND);
    return this.addNames(course);
  }

  list(query: ListCoursesQueryDto): Promise<Paginated<CourseWithNames>> {
    return this.findPage(query);
  }

  listWrittenBy(
    authorId: string,
    query: ListCoursesQueryDto,
  ): Promise<Paginated<CourseWithNames>> {
    return this.findPage({ ...query, author_id: authorId });
  }

  /** A teacher gets only the courses they wrote. */
  listOfAcademy(
    { academy, role }: AcademyAccess,
    callerId: string,
    query: ListAcademyCoursesQueryDto,
  ): Promise<Paginated<CourseWithNames>> {
    return this.findPage({
      ...query,
      academy_id: academy.id,
      author_id: role === AcademyRole.teacher ? callerId : undefined,
    });
  }

  async update(
    course: CourseSummary,
    callerId: string,
    { thumbnail_id, ...dto }: UpdateCourseDto,
  ): Promise<CourseWithNames> {
    // A form sends back what it did not change, which may be another person's upload.
    const thumbnail =
      thumbnail_id && thumbnail_id !== course.thumbnail_id
        ? await this.files.findThumbnail(thumbnail_id, callerId)
        : undefined;
    const intro_video_id =
      dto.intro_video_id === course.intro_video_id
        ? undefined
        : dto.intro_video_id;
    if (intro_video_id) await this.files.assertVideo(intro_video_id, callerId);

    const updated = await this.coursesRepository.update(course.id, {
      ...dto,
      intro_video_id,
      thumbnail,
      images: await this.readImages(dto.introduction, callerId),
    });
    this.outbox.deliver();
    return this.addNames(updated);
  }

  async setPrice(id: string, priceCents: number): Promise<void> {
    const changed = await this.coursesRepository.setPrice(id, priceCents);
    if (changed === 0) throw new AppException(ErrorCode.COURSE_NOT_FOUND);
  }

  async softDelete(id: string): Promise<void> {
    const changed = await this.coursesRepository.softDelete(id);
    if (changed === 0) throw new AppException(ErrorCode.COURSE_NOT_FOUND);
  }

  async signIntroVideo({
    intro_video_id,
  }: CourseSummary): Promise<PlaybackUrl> {
    if (!intro_video_id) throw new AppException(ErrorCode.VIDEO_NOT_FOUND);
    return this.storage.signPlaybackUrl(intro_video_id);
  }

  /** Left out: the introduction does not change. Cleared: it has no images. */
  private async readImages(
    introduction: string | null | undefined,
    callerId: string,
  ) {
    return introduction === undefined
      ? undefined
      : this.files.readImages(introduction ?? '', callerId);
  }

  private async findPage(
    query: ListCoursesQueryDto & { author_id?: string },
  ): Promise<Paginated<CourseWithNames>> {
    const { items, total } = await this.coursesRepository.findMany(query);
    const namesOf = await this.names.loadFor(items);
    return {
      data: items.map((course) => ({ ...course, ...namesOf(course) })),
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  private async addNames<C extends CourseSummary>(course: C) {
    const namesOf = await this.names.loadFor([course]);
    return { ...course, ...namesOf(course) };
  }
}
