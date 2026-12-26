import { Injectable } from '@nestjs/common';
import { CoursesPrismaService } from '../../prisma/courses-prisma.service';
import { CourseStatus, type Prisma } from '../../prisma/generated/client';
import { COURSE_OMIT } from '../../access/course-access.types';
import { toDayRange } from '../../../utils/day-range.util';
import { escapeLike } from '../../../utils/escape-like.util';
import type { ListCatalogueCoursesQueryDto } from '../../dto/request/list-catalogue-courses.dto';
import {
  COURSE_CARD_INCLUDE,
  type CourseCardRow,
  type WithCardFacts,
} from '../../types/catalogue.types';
import {
  OUTLINE_INCLUDE,
  type CourseWithOutline,
} from '../../types/courses.types';

/** What the public may see. A closed course is left out too. */
const PUBLISHED = {
  status: CourseStatus.published,
  deleted_at: null,
} as const satisfies Prisma.CourseWhereInput;

@Injectable()
export class CatalogueRepository {
  constructor(private readonly prisma: CoursesPrismaService) {}

  async findCourses(
    query: ListCatalogueCoursesQueryDto,
  ): Promise<{ items: CourseCardRow[]; total: number }> {
    const where = whereCourses(query);
    const [items, total] = await this.prisma.client.$transaction([
      this.prisma.client.course.findMany({
        where,
        omit: COURSE_OMIT,
        include: COURSE_CARD_INCLUDE,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ published_at: 'desc' }, { id: 'desc' }],
      }),
      this.prisma.client.course.count({ where }),
    ]);
    return { items, total };
  }

  findCourse(id: string): Promise<(CourseWithOutline & WithCardFacts) | null> {
    return this.prisma.client.course.findFirst({
      where: { id, ...PUBLISHED },
      include: { ...OUTLINE_INCLUDE, ...COURSE_CARD_INCLUDE },
    });
  }

  /** The published courses of each teacher who has one. `authorId` narrows it to one. */
  async countByAuthor(authorId?: string): Promise<Map<string, number>> {
    const rows = await this.prisma.client.course.groupBy({
      by: ['author_id'],
      where: { ...PUBLISHED, author_id: authorId ?? { not: null } },
      _count: { _all: true },
    });
    return toCounts(rows.map((row) => [row.author_id, row._count._all]));
  }

  async countByAcademy(academyId?: string): Promise<Map<string, number>> {
    const rows = await this.prisma.client.course.groupBy({
      by: ['academy_id'],
      where: { ...PUBLISHED, academy_id: academyId ?? { not: null } },
      _count: { _all: true },
    });
    return toCounts(rows.map((row) => [row.academy_id, row._count._all]));
  }

  async findAuthorIds(academyId: string): Promise<string[]> {
    const counts = await this.prisma.client.course.groupBy({
      by: ['author_id'],
      where: { ...PUBLISHED, academy_id: academyId, author_id: { not: null } },
    });
    return counts.flatMap(({ author_id }) => (author_id ? [author_id] : []));
  }
}

function toCounts(rows: [string | null, number][]): Map<string, number> {
  return new Map(
    rows.filter((row): row is [string, number] => row[0] !== null),
  );
}

function whereCourses({
  search,
  price_min,
  price_max,
  published_from,
  published_to,
  author_id,
  academy_id,
}: ListCatalogueCoursesQueryDto): Prisma.CourseWhereInput {
  const contains = search ? escapeLike(search) : undefined;
  return {
    ...PUBLISHED,
    author_id,
    academy_id,
    price_cents: { gte: price_min, lte: price_max },
    published_at: toDayRange(published_from, published_to),
    ...(contains
      ? {
          OR: [
            { title: { contains, mode: 'insensitive' } },
            { description: { contains, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
}
