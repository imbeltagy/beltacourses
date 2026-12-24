import type { CourseProgress } from "../types/api/learning";
import type { LearnCourse } from "../types/api/learn-course";
import type { CatalogueLecture } from "../types/api/catalogue";

export type PlacedLecture = CatalogueLecture & {
  moduleNumber: number;
  number: number;
  moduleSize: number;
};

/** Every lecture in the order of the course, with where it sits. */
export const placedLectures = ({ modules }: LearnCourse): PlacedLecture[] =>
  modules.flatMap(({ lectures }, moduleIndex) =>
    lectures.map((lecture, index) => ({
      ...lecture,
      moduleNumber: moduleIndex + 1,
      number: index + 1,
      moduleSize: lectures.length,
    })),
  );

export type LectureState = "done" | "current" | "open" | "locked";

/** A demo is open to everyone; the rest follows the progress. */
export function lectureState(
  { id, is_demo }: CatalogueLecture,
  progress: CourseProgress,
): LectureState {
  if (progress.completed_lecture_ids.includes(id)) return "done";
  if (progress.next_lecture?.id === id) return "current";

  return is_demo || progress.unlocked_lecture_ids.includes(id)
    ? "open"
    : "locked";
}

export const lecturePath = (courseId: string, lectureId: string) =>
  `/courses/${courseId}/lectures/${lectureId}`;
