import type { Paginated } from '@repo/backend/pagination';
import type { Academy } from '../../iam/types/academies.types';
import type { PublicProfile } from '../../iam/types/user.types';
import type { CourseSummary } from '../access/course-access.types';
import type { Prisma } from '../prisma/generated/client';
import type { CourseDetails, CourseWithNames } from './courses.types';

/** What a course card says about the lectures. One demo is enough to know there is one. */
export const COURSE_CARD_INCLUDE = {
  _count: { select: { lectures: true } },
  lectures: { where: { is_demo: true }, select: { id: true }, take: 1 },
} as const satisfies Prisma.CourseInclude;

export type WithCardFacts = Pick<
  Prisma.CourseGetPayload<{ include: typeof COURSE_CARD_INCLUDE }>,
  '_count' | 'lectures'
>;

export type CourseCardRow = CourseSummary & WithCardFacts;

export type CourseCardFacts = {
  lecture_count: number;
  has_free_demo: boolean;
};

export type PublicCourse = CourseWithNames & CourseCardFacts;

export type PublicCourseDetails = CourseDetails & CourseCardFacts;

type WithCount<T> = T & { courses_count: number };

export type PublicTeacher = WithCount<PublicProfile>;

export type PublicAcademy = WithCount<Academy>;

export type PublicAcademyDetails = PublicAcademy & {
  /** Those with a published course there. */
  teachers: PublicProfile[];
};

export type PublicTeachers = Paginated<PublicTeacher>;

export type PublicAcademies = Paginated<PublicAcademy>;
