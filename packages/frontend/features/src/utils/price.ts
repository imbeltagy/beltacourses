import { PAID_PRICE_MIN_CENTS, PRICE_MAX_CENTS } from "../configs/courses";

/** `""` is "not set". */
export const centsToInput = (cents: number | null) =>
  cents === null ? "" : String(cents / 100);

export const inputToCents = (value: string) => Math.round(Number(value) * 100);

/** Free, or at least $1, with whole cents. */
export function isValidPrice(value: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return false;

  const cents = inputToCents(value);
  return (
    cents === 0 || (cents >= PAID_PRICE_MIN_CENTS && cents <= PRICE_MAX_CENTS)
  );
}
