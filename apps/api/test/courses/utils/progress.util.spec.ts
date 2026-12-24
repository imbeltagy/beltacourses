import { progressOf } from '../../../src/courses/utils/progress.util';

const step = (id: string, is_demo = false) => ({ id, title: id, is_demo });
const row = (
  lecture_id: string,
  first_completed_at: Date | null,
  completed_at: Date | null,
) => ({ lecture_id, first_completed_at, completed_at });
const done = (id: string) => row(id, new Date(), new Date());
const undone = (id: string) => row(id, new Date(), null);
const opened = (id: string) => row(id, null, null);

const STEPS = [step('a'), step('b'), step('c'), step('d', true)];

describe('progressOf', () => {
  it('opens the first lecture and the demos at the start', () => {
    expect(progressOf(STEPS, [])).toEqual({
      percent: 0,
      completed_lecture_ids: [],
      unlocked_lecture_ids: ['a', 'd'],
      next_lecture: { id: 'a', title: 'a' },
    });
  });

  it('opens the one after a completed lecture', () => {
    expect(progressOf(STEPS, [done('a')])).toMatchObject({
      percent: 25,
      unlocked_lecture_ids: ['a', 'b', 'd'],
      next_lecture: { id: 'b' },
    });
  });

  it('keeps the next one open after an undo, and lowers the percent', () => {
    expect(progressOf(STEPS, [undone('a')])).toMatchObject({
      percent: 0,
      unlocked_lecture_ids: ['a', 'b', 'd'],
      next_lecture: { id: 'a' },
    });
  });

  it('keeps a completed lecture open wherever it moved', () => {
    const reordered = [step('c'), step('b'), step('a')];

    expect(progressOf(reordered, [done('a')])).toMatchObject({
      unlocked_lecture_ids: ['c', 'a'],
    });
  });

  it('counts only the lectures of the course now', () => {
    expect(progressOf([step('a')], [done('a'), done('gone')])).toMatchObject({
      percent: 100,
      next_lecture: null,
    });
  });

  it('is nothing for a course without lectures', () => {
    expect(progressOf([], [])).toMatchObject({
      percent: 0,
      next_lecture: null,
    });
  });

  it('keeps an opened lecture open, without opening the next', () => {
    expect(progressOf(STEPS, [opened('b')])).toMatchObject({
      percent: 0,
      unlocked_lecture_ids: ['a', 'b', 'd'],
    });
  });

  const withDemo = [step('a'), step('x', true), step('b'), step('c')];

  it('lets a completed demo open nothing', () => {
    expect(progressOf(withDemo, [done('x')])).toMatchObject({
      unlocked_lecture_ids: ['a', 'x'],
    });
  });

  it('reads the sequence past a demo', () => {
    expect(progressOf(withDemo, [done('a')])).toMatchObject({
      unlocked_lecture_ids: ['a', 'x', 'b'],
    });
  });

  it('opens the first lecture that is not a demo', () => {
    expect(progressOf([step('x', true), step('a')], [])).toMatchObject({
      unlocked_lecture_ids: ['x', 'a'],
    });
  });
});
