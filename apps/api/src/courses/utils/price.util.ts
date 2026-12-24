import {
  PAID_PRICE_MIN_CENTS,
  PRICE_MAX_CENTS,
} from '../constants/courses.constants';

export function isPriceCents(value: unknown): boolean {
  return (
    Number.isInteger(value) &&
    (value === 0 ||
      ((value as number) >= PAID_PRICE_MIN_CENTS &&
        (value as number) <= PRICE_MAX_CENTS))
  );
}
