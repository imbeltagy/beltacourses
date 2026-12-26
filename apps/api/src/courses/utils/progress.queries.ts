import type { Prisma } from '../prisma/generated/client';
import { progressOf, type CompletionRow, type Step } from './progress.util';

// Functions, not a provider: the access resolver needs them too.

type CourseStep = Step & { course_id: string };
type CourseRow = CompletionRow & { course_id: string };

/**
 * The lectures of the courses, each course's in order, and the rows of the student. A lecture
 * that the sequence opens now is stored as open first, so a later change of the course
 * cannot lock it again.
 */
export async function openReached(
  client: Prisma.TransactionClient,
  user_id: string,
  courseIds: string[],
): Promise<{ steps: CourseStep[]; rows: CourseRow[] }> {
  const [steps, rows] = await Promise.all([
    client.lecture.findMany({
      where: { course_id: { in: courseIds } },
      select: { id: true, course_id: true, title: true, is_demo: true },
      orderBy: [{ module: { position: 'asc' } }, { position: 'asc' }],
    }),
    client.lectureCompletion.findMany({
      where: { user_id, course_id: { in: courseIds } },
      select: {
        lecture_id: true,
        course_id: true,
        first_completed_at: true,
        completed_at: true,
      },
    }),
  ]);

  const opened = newlyOpen(steps, rows);
  if (opened.length > 0) {
    await client.lectureCompletion.createMany({
      data: opened.map(({ id, course_id }) => ({
        user_id,
        course_id,
        lecture_id: id,
      })),
      skipDuplicates: true,
    });
  }
  return { steps, rows };
}

/** A demo is open anyway, so nothing is stored for it. */
function newlyOpen(steps: CourseStep[], rows: CourseRow[]): CourseStep[] {
  const stored = new Set(rows.map((row) => row.lecture_id));
  const courseIds = [...new Set(steps.map((step) => step.course_id))];
  return courseIds.flatMap((courseId) => {
    const ofCourse = steps.filter((step) => step.course_id === courseId);
    const { unlocked_lecture_ids } = progressOf(
      ofCourse,
      rows.filter((row) => row.course_id === courseId),
    );
    return ofCourse.filter(
      ({ id, is_demo }) =>
        !is_demo && !stored.has(id) && unlocked_lecture_ids.includes(id),
    );
  });
}
