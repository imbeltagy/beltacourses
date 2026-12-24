import { WriteQueue } from '../../src/ledger/write-queue';

const MAX_WAIT_MS = 1000;

describe('WriteQueue', () => {
  let queue: WriteQueue;

  beforeEach(() => {
    jest.useFakeTimers();
    queue = new WriteQueue(MAX_WAIT_MS, () => new Error('waited too long'));
  });
  afterEach(() => jest.useRealTimers());

  const writeFor = (ms: number, onStart: () => void = () => {}) =>
    jest.fn(() => {
      onStart();
      return new Promise<number>((resolve) => setTimeout(resolve, ms, ms));
    });

  it('runs one write at a time, in order', async () => {
    const started: string[] = [];
    const results = [
      queue.run(writeFor(300, () => started.push('a'))),
      queue.run(writeFor(10, () => started.push('b'))),
      queue.run(writeFor(20, () => started.push('c'))),
    ];

    await jest.advanceTimersByTimeAsync(299);
    expect(started).toEqual(['a']);
    await jest.advanceTimersByTimeAsync(1);
    expect(started).toEqual(['a', 'b']);
    await jest.advanceTimersByTimeAsync(30);

    expect(started).toEqual(['a', 'b', 'c']);
    await expect(Promise.all(results)).resolves.toEqual([300, 10, 20]);
  });

  it('goes on after a write that fails', async () => {
    const before = queue.run(() => Promise.resolve('before'));
    const failed = queue.run(() => Promise.reject(new Error('refused')));
    const after = queue.run(() => Promise.resolve('after'));

    await expect(failed).rejects.toThrow('refused');
    await expect(before).resolves.toBe('before');
    await expect(after).resolves.toBe('after');
  });

  it('refuses a write that waits too long, and never runs it', async () => {
    const slow = queue.run(writeFor(MAX_WAIT_MS * 2));
    const waiting = writeFor(1);
    const refused = expect(queue.run(waiting)).rejects.toThrow(
      'waited too long',
    );

    await jest.advanceTimersByTimeAsync(MAX_WAIT_MS);
    await refused;
    await jest.advanceTimersByTimeAsync(MAX_WAIT_MS);
    await expect(slow).resolves.toBe(MAX_WAIT_MS * 2);

    await expect(queue.run(() => Promise.resolve('next'))).resolves.toBe(
      'next',
    );
    expect(waiting).not.toHaveBeenCalled();
  });
});
