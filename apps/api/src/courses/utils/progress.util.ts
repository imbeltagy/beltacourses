/** A lecture in the order of the course. */
export type Step = { id: string; title: string; is_demo: boolean };

/** `completed_at` is `null` when the completion was undone. */
export type CompletionRow = { lecture_id: string; completed_at: Date | null };

export type Progress = {
  percent: number;
  completed_lecture_ids: string[];
  unlocked_lecture_ids: string[];
  /** The first open lecture not completed; `null` when all are. */
  next_lecture: Pick<Step, 'id' | 'title'> | null;
};

/**
 * A lecture is open when it is a demo, the first one, was completed once itself, or the one
 * before it was.
 */
export function progressOf(steps: Step[], rows: CompletionRow[]): Progress {
  const seen = new Map(rows.map((row) => [row.lecture_id, row.completed_at]));
  const unlocked = steps.filter(
    ({ id, is_demo }, index) =>
      index === 0 || is_demo || seen.has(id) || seen.has(steps[index - 1]?.id ?? ''),
  );
  const completed = steps.filter(({ id }) => seen.get(id));
  const next = unlocked.find(({ id }) => !seen.get(id));

  return {
    percent: steps.length
      ? Math.floor((completed.length * 100) / steps.length)
      : 0,
    completed_lecture_ids: completed.map(({ id }) => id),
    unlocked_lecture_ids: unlocked.map(({ id }) => id),
    next_lecture: next ? { id: next.id, title: next.title } : null,
  };
}
