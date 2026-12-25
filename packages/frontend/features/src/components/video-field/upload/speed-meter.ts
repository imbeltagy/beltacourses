import { SPEED_WINDOW_MS } from "../../../configs/uploads";

/** Bytes per second over the last moments. */
export class SpeedMeter {
  private samples: { at: number; loaded: number }[] = [];

  add(loaded: number) {
    const at = Date.now();
    this.samples = this.samples.filter(
      (sample) => at - sample.at < SPEED_WINDOW_MS,
    );
    this.samples.push({ at, loaded });
  }

  reset() {
    this.samples = [];
  }

  /** `undefined` until there is enough to tell. */
  get speed(): number | undefined {
    const first = this.samples[0];
    const last = this.samples.at(-1);
    if (!first || !last || last.at - first.at < 1000) return undefined;

    const speed = ((last.loaded - first.loaded) * 1000) / (last.at - first.at);
    return speed > 0 ? speed : undefined;
  }
}
