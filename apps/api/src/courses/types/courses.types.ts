import type { Course, Lecture, Prisma } from '../prisma/generated/client';
import type { CourseSummary } from '../access/course-access.types';
import type { FileLink } from '@repo/backend/uploads-contract';
import type { Permission } from '../../iam/constants/permissions.constants';
import type { PublishRequirement } from '../utils/publish-requirements.util';

export const LISTED_COURSE_INCLUDE = {
  _count: { select: { lectures: true } },
} as const satisfies Prisma.CourseInclude;

export type CountedCourse = CourseSummary & { _count: { lectures: number } };

/** A row of a management list. */
export type ListedCourse = CountedCourse &
  CourseNames & { lecture_count: number; permissions: Permission[] };

export type PublishState = {
  missing_to_publish: PublishRequirement[];
  empty_lecture_ids: string[];
};

export const OUTLINE_INCLUDE = {
  modules: {
    orderBy: { position: 'asc' },
    include: {
      lectures: {
        orderBy: { position: 'asc' },
        select: {
          id: true,
          title: true,
          description: true,
          is_demo: true,
          video_id: true,
        },
      },
    },
  },
} as const satisfies Prisma.CourseInclude;

export type CourseWithOutline = Prisma.CourseGetPayload<{
  include: typeof OUTLINE_INCLUDE;
}>;

/** A row of another module. `name` is `null` when that row was deleted. */
export type NamedRef = { id: string; name: string | null };

export type CourseNames = {
  author: NamedRef | null;
  academy: NamedRef | null;
};

export type CourseWithNames = CourseSummary & CourseNames;

export type CourseDetails = CourseWithOutline & CourseNames;

/** The images a Markdown text uses, and the files the caller may add to it. */
export type ContentImages = {
  urls: string[];
  uploads: FileLink[];
};

export type NewCourse = Pick<
  Course,
  'title' | 'description' | 'author_id' | 'academy_id'
> & {
  thumbnail: FileLink;
  introduction?: string | null;
  images?: ContentImages;
  intro_video_id?: string | null;
};

/** A field left out stays as it is. */
export type CourseChanges = Partial<
  Omit<NewCourse, 'author_id' | 'academy_id'>
>;

/** A field left out stays as it is. */
export type LectureChanges = Partial<
  Pick<Lecture, 'title' | 'description' | 'content' | 'video_id' | 'is_demo'>
> & { images?: ContentImages };

export type NewLecture = LectureChanges & Pick<Lecture, 'title'>;

/** Every module of a course in order, each with its lectures in order. */
export type OutlineOrder = { id: string; lecture_ids: string[] }[];
