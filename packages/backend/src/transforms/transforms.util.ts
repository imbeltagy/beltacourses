import type { TransformFnParams } from 'class-transformer';

/** A blank form field means "not provided" on create. */
export function blankToUndefined({ value }: TransformFnParams): unknown {
  return value === '' ? undefined : value;
}

/** A blank form field means "clear this" on update — forms can't send JSON null. */
export function blankToNull({ value }: TransformFnParams): unknown {
  return value === '' ? null : value;
}
