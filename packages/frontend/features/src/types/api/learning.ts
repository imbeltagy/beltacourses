import type { CatalogueCourse } from "./catalogue";
import type { CourseStatus } from "./courses";
import type { Purchase } from "./purchases";

/** The last completed or refunded purchase of the course. */
export type ViewerPurchase = Pick<Purchase, "id" | "status" | "completed_at">;

export type CourseViewer = {
  saved: boolean;
  owned: boolean;
  /** Owns it, wrote it, or runs its academy. */
  can_watch: boolean;
  purchase: ViewerPurchase | null;
};

export type NextLecture = { id: string; title: string };

export type CourseProgress = {
  percent: number;
  completed_lecture_ids: string[];
  unlocked_lecture_ids: string[];
  next_lecture: NextLecture | null;
};

export type OwnedCourse = CatalogueCourse & {
  status: CourseStatus;
  progress_percent: number;
  next_lecture: NextLecture | null;
};
