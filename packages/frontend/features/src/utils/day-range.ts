import type { DayRange } from "@repo/frontend/components/date-range-picker";
import { isValidDay } from "./is-valid-day";

/** A year that is still being typed reads as a very old one, such as 0002. */
const FIRST_DAY = "1900-01-01";

/** The range when the API would take both days, otherwise `undefined`. */
export function toDayRange(from: unknown, to: unknown): DayRange | undefined {
  if (typeof from !== "string" || typeof to !== "string") return undefined;
  if (!isValidDay(from) || !isValidDay(to)) return undefined;

  return FIRST_DAY <= from && from <= to ? { from, to } : undefined;
}
