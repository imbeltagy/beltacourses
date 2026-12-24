import type { Paginated } from '@repo/backend/pagination';
import type { AcademyWithLogo } from '../../iam/access/access.types';
import type { PublicProfile } from '../../iam/types/user.types';
import type { CourseDetails, CourseWithNames } from './courses.types';

export type PublicCourse = CourseWithNames;

export type PublicCourseDetails = CourseDetails;

type WithCount<T> = T & { courses_count: number };

export type PublicTeacher = WithCount<PublicProfile>;

export type PublicAcademy = WithCount<AcademyWithLogo>;

export type PublicAcademyDetails = PublicAcademy & {
  /** Those with a published course there. */
  teachers: PublicProfile[];
};

export type PublicTeachers = Paginated<PublicTeacher>;

export type PublicAcademies = Paginated<PublicAcademy>;
