import { AppException, ErrorCode } from '@repo/backend/errors';
import type { CourseFile, Prisma } from '@repo/db';
import { saveEvents } from '../../../events/save-events.util';
import type { ContentImages } from '../../types/courses.types';

// Functions, not a provider: each one runs inside the transaction of the repository that
// saves the course, the module or the lecture.

type Transaction = Prisma.TransactionClient;

/** The files one saved change starts to use, and those it stops using. */
export type FileChange = { added: string[]; dropped: string[] };

/** The introduction of a course, or the content of a lecture. */
export type TextOwner = Pick<CourseFile, 'course_id' | 'lecture_id'>;

/** `next` left out keeps the current file. */
export function replaceFile(
  current: string | null,
  next: string | null | undefined,
): FileChange {
  if (next === undefined || next === current) return { added: [], dropped: [] };
  return { added: next ? [next] : [], dropped: current ? [current] : [] };
}

/**
 * Holds the files until the transaction ends. Two courses can use the same image, and only
 * the last one to drop it may release it.
 */
export async function lockFiles(tx: Transaction, ids: string[]): Promise<void> {
  // The same order everywhere, so two transactions never wait for each other.
  for (const id of [...new Set(ids)].sort()) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${id}, 0))`;
  }
}

/** A thumbnail and a video are used once, so sending a form twice creates one course. */
export async function assertUnused(
  tx: Transaction,
  ids: string[],
): Promise<void> {
  if ((await findUsed(tx, ids)).size > 0) {
    throw new AppException(ErrorCode.FILE_ALREADY_USED);
  }
}

export async function findTextFiles(
  tx: Transaction,
  owner: TextOwner,
): Promise<string[]> {
  const rows = await tx.courseFile.findMany({ where: owner });
  return rows.map(({ file_id }) => file_id);
}

/**
 * Makes `course_files` match the images of a text. An image must be a new upload of the
 * caller, or already in a text of the same course.
 */
export async function replaceImages(
  tx: Transaction,
  owner: TextOwner,
  { urls, uploads }: ContentImages,
): Promise<FileChange> {
  const saved = await tx.courseFile.findMany({
    where: { course_id: owner.course_id },
  });
  const idByUrl = new Map([
    ...uploads.map(({ id, url }) => [url, id] as const),
    ...saved.map(({ file_id, url }) => [url, file_id] as const),
  ]);
  const current = saved.filter((row) => row.lecture_id === owner.lecture_id);

  const added = urls
    .filter((url) => !current.some((row) => row.url === url))
    .map((url) => {
      const file_id = idByUrl.get(url);
      if (!file_id) throw new AppException(ErrorCode.INVALID_CONTENT_IMAGE);
      return { ...owner, url, file_id };
    });
  const dropped = current.filter((row) => !urls.includes(row.url));

  await tx.courseFile.deleteMany({
    where: { id: { in: dropped.map(({ id }) => id) } },
  });
  await tx.courseFile.createMany({ data: added });

  return {
    added: added.map(({ file_id }) => file_id),
    dropped: dropped.map(({ file_id }) => file_id),
  };
}

/** Call it after every other write, with the files locked. */
export async function saveFileEvents(
  tx: Transaction,
  changes: FileChange[],
): Promise<void> {
  const linked = [...new Set(changes.flatMap(({ added }) => added))];
  const dropped = [...new Set(changes.flatMap((change) => change.dropped))];
  const used = await findUsed(tx, dropped);
  const released = dropped.filter((id) => !used.has(id));

  await saveEvents(tx, [
    ...(linked.length > 0
      ? [{ name: 'files.linked' as const, payload: { file_ids: linked } }]
      : []),
    ...(released.length > 0
      ? [{ name: 'files.released' as const, payload: { file_ids: released } }]
      : []),
  ]);
}

async function findUsed(tx: Transaction, ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();

  const courses = await tx.course.findMany({
    where: {
      OR: [{ thumbnail_id: { in: ids } }, { intro_video_id: { in: ids } }],
    },
    select: { thumbnail_id: true, intro_video_id: true },
  });
  const lectures = await tx.lecture.findMany({
    where: { video_id: { in: ids } },
    select: { video_id: true },
  });
  const images = await tx.courseFile.findMany({
    where: { file_id: { in: ids } },
    select: { file_id: true },
  });

  const using = [
    ...courses.flatMap((row) => [row.thumbnail_id, row.intro_video_id]),
    ...lectures.map((row) => row.video_id),
    ...images.map((row) => row.file_id),
  ];
  return new Set(ids.filter((id) => using.includes(id)));
}
