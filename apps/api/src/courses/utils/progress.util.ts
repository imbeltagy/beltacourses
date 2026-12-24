/** A lecture in the order of the course. */
export type Step = { id: string; title: string; is_demo: boolean };

/**
 * A lecture that is open to the student. `first_completed_at` stays when the completion is
 * undone; both are `null` for one that was only opened.
 */
export type CompletionRow = {
  lecture_id: string;
  first_completed_at: Date | null;
  completed_at: Date | null;
};

export type Progress = {
  percent: number;
  completed_lecture_ids: string[];
  unlocked_lecture_ids: string[];
  /** The first open lecture not completed; `null` when all are. */
  next_lecture: Pick<Step, 'id' | 'title'> | null;
};

/**
 * A lecture is open when it is a demo, was opened before, is the first that is not a demo,
 * or follows a completed one. Demos are outside the sequence: they open nothing.
 */
export function progressOf(steps: Step[], rows: CompletionRow[]): Progress {
  const seen = new Map(rows.map((row) => [row.lecture_id, row]));
  let previousDone = true;
  const unlocked = steps.filter(({ id, is_demo }) => {
    const open = is_demo || seen.has(id) || previousDone;
    if (!is_demo) previousDone = Boolean(seen.get(id)?.first_completed_at);
    return open;
  });
  const completed = steps.filter(({ id }) => seen.get(id)?.completed_at);
  const next = unlocked.find(({ id }) => !seen.get(id)?.completed_at);

  return {
    percent: steps.length
      ? Math.floor((completed.length * 100) / steps.length)
      : 0,
    completed_lecture_ids: completed.map(({ id }) => id),
    unlocked_lecture_ids: unlocked.map(({ id }) => id),
    next_lecture: next ? { id: next.id, title: next.title } : null,
  };
}
