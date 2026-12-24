import { applyDecorators } from '@nestjs/common';
import { blankToUndefined } from '@repo/backend/transforms';
import { Transform } from 'class-transformer';
import { IsISO8601, IsOptional, Matches } from 'class-validator';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/** A `YYYY-MM-DD` day of a query string, which may be left out. */
export function IsOptionalDay() {
  return applyDecorators(
    IsOptional(),
    Transform(blankToUndefined),
    Matches(DAY),
    IsISO8601({ strict: true }),
  );
}

/** Whole days in UTC, the last one too. Either end may be left out. */
export function toDayRange(from?: string, to?: string) {
  return {
    gte: from ? new Date(from) : undefined,
    lt: to ? new Date(new Date(to).getTime() + DAY_MS) : undefined,
  };
}
