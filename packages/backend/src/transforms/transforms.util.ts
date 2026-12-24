import type { TransformFnParams } from 'class-transformer';

/** A blank form field means "not provided" on create. */
export function blankToUndefined({ value }: TransformFnParams): unknown {
  return value === '' ? undefined : value;
}

/** A blank form field means "clear this" on update — forms can't send JSON null. */
export function blankToNull({ value }: TransformFnParams): unknown {
  return value === '' ? null : value;
}

/**
 * For every free text a request brings. A multipart form sends each line break as two
 * characters, and Postgres cannot store NUL.
 */
export function toCleanText({ value }: TransformFnParams): unknown {
  return typeof value === 'string'
    ? value.replaceAll('\0', '').replaceAll('\r\n', '\n')
    : value;
}

export function trim({ value }: TransformFnParams): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** For a number in a query string: `Number('')` would turn a blank one into 0. */
export function toOptionalNumber({ obj, key }: TransformFnParams): unknown {
  const raw = (obj as Record<string, unknown>)[key];
  return raw === '' || raw === undefined ? undefined : Number(raw);
}
