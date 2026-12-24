import { progressOf } from '../../../src/courses/utils/progress.util';

const step = (id: string, is_demo = false) => ({ id, title: id, is_demo });
const done = (lecture_id: string) => ({ lecture_id, completed_at: new Date() });
const undone = (lecture_id: string) => ({ lecture_id, completed_at: null });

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
});
