/** Appends a query to a path that has none. `undefined` values are left out. */
export function withQuery(
  path: string,
  query: Record<string, string | undefined>,
): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, value);
  }

  return params.size > 0 ? `${path}?${params}` : path;
}
