import type { Paginated, PaginationQuery } from "./common";
import type { Permission } from "./permissions";

export const COURSE_STATUSES = ["draft", "published", "closed"] as const;
export type CourseStatus = (typeof COURSE_STATUSES)[number];

export type FileLink = { id: string; url: string };

/** `name` is `null` once the user or academy is deleted. */
export type NamedRef = { id: string; name: string | null };

export type Course = {
  id: string;
  title: string;
  description: string;
  thumbnail: FileLink;
  /** US cents. `null` until it is set. */
  price_cents: number | null;
  status: CourseStatus;
  /** `null` for a course made by academy staff. */
  author: NamedRef | null;
  academy: NamedRef | null;
  created_at: string;
  updated_at: string;
};

export type OutlineLecture = {
  id: string;
  title: string;
  description: string | null;
  is_demo: boolean;
  has_video: boolean;
};

export type CourseModule = {
  id: string;
  title: string;
  description: string | null;
};

export type OutlineModule = CourseModule & { lectures: OutlineLecture[] };

export const PUBLISH_REQUIREMENTS = [
  "price",
  "lectures",
  "lecture_content",
  "profit_share",
] as const;
export type PublishRequirement = (typeof PUBLISH_REQUIREMENTS)[number];

/** A row of a management list. */
export type ManagedCourse = Course & {
  lecture_count: number;
  permissions: Permission[];
};

export type CourseDetails = Course & {
  /** Empty unless the course is a draft. */
  missing_to_publish: PublishRequirement[];
  /** Lectures with neither text nor video. Empty unless the course is a draft. */
  empty_lecture_ids: string[];
  introduction: string | null;
  intro_video_id: string | null;
  /** The last time. `null` for a draft. */
  published_at: string | null;
  closed_at: string | null;
  modules: OutlineModule[];
  permissions: Permission[];
};

export type Lecture = {
  id: string;
  course_id: string;
  module_id: string;
  title: string;
  description: string | null;
  /** Markdown, `""` when none. */
  content: string;
  video_id: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
};

export type Playback = { url: string; expires_at: string };

export type ListCoursesQuery = PaginationQuery & {
  /** Matches the title, case-insensitive. */
  search?: string;
  status?: CourseStatus;
  academy_id?: string;
  /** The teacher of an academy's courses. */
  author_id?: string;
};

export type ListCoursesResponse = Paginated<ManagedCourse>;

export type CreateCourseInput = {
  title: string;
  description: string;
  thumbnail_id: string;
  introduction?: string;
  intro_video_id?: string;
  academy_id?: string;
};

export type UpdateCourseInput = {
  title?: string;
  description?: string;
  thumbnail_id?: string;
  /** `""` clears it. */
  introduction?: string;
  /** `null` removes it. */
  intro_video_id?: string | null;
};

export type ModuleInput = {
  title: string;
  /** `""` clears it. */
  description?: string;
};

export type LectureInput = {
  title: string;
  description?: string;
  content?: string;
  /** `null` removes it. */
  video_id?: string | null;
  is_demo?: boolean;
};

export type Outline = { id: string; lecture_ids: string[] }[];
