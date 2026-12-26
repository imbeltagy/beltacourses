import { AppException, ErrorCode } from '@repo/backend/errors';
import { CourseStatus, type Prisma } from '../../prisma/generated/client';
import {
  isEmptyLecture,
  missingLectureRequirements,
  type LectureState,
} from '../../utils/publish-requirements.util';

// Functions, not a provider: they run inside the transaction of the repository that saves
// the course, the module or the lecture.

export async function findLectureState(
  tx: Prisma.TransactionClient,
  course_id: string,
): Promise<LectureState> {
  const count = await tx.lecture.count({ where: { course_id } });
  const withoutVideo = await tx.lecture.findMany({
    where: { course_id, video_id: null },
    select: { id: true, content: true },
  });
  return {
    count,
    empty_ids: withoutVideo.filter(isEmptyLecture).map(({ id }) => id),
  };
}

/**
 * Call it after the change, with the course locked: it undoes a change that would leave a
 * published course unpublishable.
 */
export async function assertStillPublishable(
  tx: Prisma.TransactionClient,
  courseId: string,
  status: CourseStatus,
): Promise<void> {
  if (status !== CourseStatus.published) return;

  const state = await findLectureState(tx, courseId);
  if (missingLectureRequirements(state).length > 0) {
    throw new AppException(ErrorCode.PUBLISHED_COURSE_INCOMPLETE);
  }
}
