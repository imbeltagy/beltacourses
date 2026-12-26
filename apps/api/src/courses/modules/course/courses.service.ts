import { Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '@repo/backend/errors';
import type { Paginated } from '@repo/backend/pagination';
import { AcademyRole } from '../../../iam/prisma/generated/enums';
import { OutboxService } from '../../../events/outbox.service';
import type { AcademyAccess } from '../../../iam/access/access.types';
import type { CourseSummary } from '../../access/course-access.types';
import { StorageFacade } from '../../../storage/storage.facade';
import type { PlaybackUrl } from '@repo/backend/uploads-contract';
import { AcademiesFacade } from '../../../iam/academies.facade';
import { heldCoursePermissions } from '../../access/course.policy';
import { PurchasesFacade } from '../../../purchases/purchases.facade';
import type { RequestUser } from '../../../iam/types/auth.types';
import type { CreateCourseDto } from '../../dto/request/create-course.dto';
import type { ListAcademyCoursesQueryDto } from '../../dto/request/list-academy-courses.dto';
import type { ListCoursesQueryDto } from '../../dto/request/list-courses.dto';
import type { UpdateCourseDto } from '../../dto/request/update-course.dto';
import type {
  CourseDetails,
  CourseWithNames,
  ListedCourse,
} from '../../types/courses.types';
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
    private readonly academies: AcademiesFacade,
    private readonly purchases: PurchasesFacade,
  ) {}

  async create(
    callerId: string,
    dto: CreateCourseDto,
    access: AcademyAccess | null,
  ): Promise<CourseWithNames> {
    const owner = { userId: callerId, purpose: 'course' } as const;
    const isWriter = !access || access.role === AcademyRole.teacher;
    const course = await this.storage.saving(async (claims) => {
      const thumbnail = await claims.image(owner, dto.thumbnail_id);
      if (dto.intro_video_id) await claims.video(owner, dto.intro_video_id);

      return this.coursesRepository.create({
        title: dto.title,
        description: dto.description,
        introduction: dto.introduction,
        intro_video_id: dto.intro_video_id,
        thumbnail,
        images: await this.files.readImages(dto.introduction, {
          claims,
          userId: callerId,
        }),
        author_id: isWriter ? callerId : null,
        academy_id: access?.academy.id ?? null,
      });
    });
    this.outbox.deliver();
    return this.addNames(course);
  }

  async findDetails(id: string): Promise<CourseDetails> {
    const course = await this.coursesRepository.findWithOutline(id);
    if (!course) throw new AppException(ErrorCode.COURSE_NOT_FOUND);
    return this.addNames(course);
  }

  list(
    caller: RequestUser,
    query: ListCoursesQueryDto,
  ): Promise<Paginated<ListedCourse>> {
    return this.findPage(caller, query);
  }

  listWrittenBy(
    caller: RequestUser,
    query: ListCoursesQueryDto,
  ): Promise<Paginated<ListedCourse>> {
    return this.findPage(caller, { ...query, author_id: caller.id });
  }

  listOfAcademy(
    { academy, role }: AcademyAccess,
    caller: RequestUser,
    query: ListAcademyCoursesQueryDto,
  ): Promise<Paginated<ListedCourse>> {
    return this.findPage(caller, {
      ...query,
      academy_id: academy.id,
      // A teacher's filter cannot show another teacher's courses.
      author_id: role === AcademyRole.teacher ? caller.id : query.author_id,
    });
  }

  async update(
    course: CourseSummary,
    callerId: string,
    { thumbnail_id, ...dto }: UpdateCourseDto,
  ): Promise<CourseWithNames> {
    const owner = { userId: callerId, purpose: 'course' } as const;
    // A form sends back what it did not change, which may be another person's upload.
    const newThumbnail =
      thumbnail_id === course.thumbnail_id ? undefined : thumbnail_id;
    const intro_video_id =
      dto.intro_video_id === course.intro_video_id
        ? undefined
        : dto.intro_video_id;

    const updated = await this.storage.saving(async (claims) => {
      const thumbnail = newThumbnail
        ? await claims.image(owner, newThumbnail)
        : undefined;
      if (intro_video_id) await claims.video(owner, intro_video_id);

      return this.coursesRepository.update(course.id, {
        ...dto,
        intro_video_id,
        thumbnail,
        images: await this.files.readImages(dto.introduction, {
          claims,
          userId: callerId,
          courseId: course.id,
        }),
      });
    });
    this.outbox.deliver();
    return this.addNames(updated);
  }

  async setPrice(id: string, priceCents: number): Promise<void> {
    const changed = await this.coursesRepository.setPrice(id, priceCents);
    if (changed === 0) throw new AppException(ErrorCode.COURSE_NOT_FOUND);
  }

  async softDelete(id: string): Promise<void> {
    await this.coursesRepository.softDelete(id, () =>
      this.purchases.hasSales(id),
    );
  }

  async signIntroVideo({
    intro_video_id,
  }: CourseSummary): Promise<PlaybackUrl> {
    if (!intro_video_id) throw new AppException(ErrorCode.VIDEO_NOT_FOUND);
    return this.storage.signPlaybackUrl(intro_video_id);
  }

  private async findPage(
    caller: RequestUser,
    query: ListCoursesQueryDto,
  ): Promise<Paginated<ListedCourse>> {
    const { items, total } = await this.coursesRepository.findMany(query);
    const namesOf = await this.names.loadFor(items);
    const roleIn = await this.findRoles(caller.id, items);
    return {
      data: items.map((course) => ({
        ...course,
        ...namesOf(course),
        lecture_count: course._count.lectures,
        permissions: heldCoursePermissions(
          {
            course,
            is_author: course.author_id === caller.id,
            role: roleIn(course.academy_id),
            is_preview: false,
            is_owned: false,
            is_locked: false,
          },
          caller,
        ),
      })),
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  /** The caller's role in the academy of each course, with one question for a whole list. */
  private async findRoles(
    userId: string,
    courses: CourseSummary[],
  ): Promise<(academyId: string | null) => AcademyRole | null> {
    const ids = [
      ...new Set(courses.map((c) => c.academy_id).filter((id) => id !== null)),
    ];
    const rows =
      ids.length > 0 ? await this.academies.findRoles(userId, ids) : [];
    const roles = new Map(rows.map((row) => [row.academy_id, row.role]));
    return (academyId) => (academyId && roles.get(academyId)) || null;
  }

  private async addNames<C extends CourseSummary>(course: C) {
    const namesOf = await this.names.loadFor([course]);
    return { ...course, ...namesOf(course) };
  }
}
