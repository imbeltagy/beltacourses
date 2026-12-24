import type { TransformFnParams } from 'class-transformer';

/** A blank form field means "not provided" on create. */
export function blankToUndefined({ value }: TransformFnParams): unknown {
  return value === '' ? undefined : value;
}

/** A blank form field means "clear this" on update — forms can't send JSON null. */
export function blankToNull({ value }: TransformFnParams): unknown {
  return value === '' ? null : value;
}

/** A multipart form sends every line break as two characters. */
export function toUnixLineBreaks({ value }: TransformFnParams): unknown {
  return typeof value === 'string' ? value.replaceAll('\r\n', '\n') : value;
}
