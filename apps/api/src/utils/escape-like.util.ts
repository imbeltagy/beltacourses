/** Prisma's `contains` reads `%` and `_` in the value as wildcards. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}
