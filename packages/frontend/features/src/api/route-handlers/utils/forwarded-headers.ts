/** JSON headers plus the caller's IP, so the API throttles per user, not per Next server. */
export function forwardedJsonHeaders(request: Request): Record<string, string> {
  const ip = request.headers.get("x-forwarded-for");

  return {
    "Content-Type": "application/json",
    ...(ip ? { "X-Forwarded-For": ip } : {}),
  };
}
