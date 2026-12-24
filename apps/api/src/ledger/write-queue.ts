/**
 * Runs writes one at a time, in order. Writes that touch the same accounts in
 * opposite order make Formance deadlock and retry until they time out.
 */
export class WriteQueue {
  private last: Promise<void> = Promise.resolve();

  constructor(
    private readonly maxWaitMs: number,
    private readonly createTimeoutError: () => Error,
  ) {}

  /** A write that does not get its turn in time fails without being run. */
  run<T>(write: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      let expired = false;
      const timer = setTimeout(() => {
        expired = true;
        reject(this.createTimeoutError());
      }, this.maxWaitMs);

      this.last = this.last.then(async () => {
        if (expired) return;
        clearTimeout(timer);
        await write().then(resolve, reject);
      });
    });
  }
}
