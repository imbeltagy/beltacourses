import type { Split } from '../types/purchases.types';

type Sale = {
  price_cents: number;
  platform_fee_percent: number;
  /** `null` when no teacher has a part: an academy's staff wrote the course. */
  teacher_share_percent: number | null;
  is_academy: boolean;
};

const percentOf = (cents: number, percent: number) =>
  Math.round((cents * percent) / 100);

/** The three parts always add up to the price. */
export function splitPrice({
  price_cents,
  platform_fee_percent,
  teacher_share_percent,
  is_academy,
}: Sale): Split {
  const platform_cents = percentOf(price_cents, platform_fee_percent);
  const rest = price_cents - platform_cents;
  const teacher_cents = is_academy
    ? percentOf(rest, teacher_share_percent ?? 0)
    : rest;
  return {
    platform_cents,
    teacher_cents,
    academy_cents: rest - teacher_cents,
  };
}
