/** Accounts keep their email as typed, so the case can differ from the invited one. */
export function isSameEmail(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
