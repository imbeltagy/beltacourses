/** Accounts keep their email as typed, so compare two emails only through this. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
