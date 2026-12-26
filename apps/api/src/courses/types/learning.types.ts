import type { CourseStatus } from '../prisma/generated/client';
import type { PaidPurchase } from '../../purchases/types/purchases.types';
import type { Progress } from '../utils/progress.util';
import type { PublicCourse } from './catalogue.types';
import type { CourseNames } from './courses.types';

export type OwnedCourseRow = PublicCourse & {
  status: CourseStatus;
  progress_percent: number;
  next_lecture: Progress['next_lecture'];
};

/** What the caller has to do with a course, for its page. */
export type CourseViewer = {
  saved: boolean;
  owned: boolean;
  /** Owned, written by the caller, or of an academy they run. */
  can_watch: boolean;
  purchase: PaidPurchase | null;
};

/** What the purchases module needs to know to sell a course. */
export type SaleFacts = {
  title: string;
  status: CourseStatus;
  price_cents: number | null;
  author_id: string | null;
  academy_id: string | null;
  can_watch: boolean;
};

/** A course as its sale stored it. */
export type SoldCourseRefs = {
  course_id: string;
  author_id: string | null;
  academy_id: string | null;
};

export type SoldCourse = CourseNames & {
  /** `null` when the course no longer exists. */
  thumbnail: { id: string; url: string } | null;
};
