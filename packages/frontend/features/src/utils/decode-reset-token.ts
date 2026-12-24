type ResetTokenClaims = {
  email: string;
  /** Seconds since the epoch. */
  exp: number;
};

/**
 * Reads the claims for display only; the API is what verifies the token.
 * Returns only the claims it could read, so a broken token gives `{}`.
 */
export function decodeResetToken(token: string): Partial<ResetTokenClaims> {
  try {
    const payload = token.split(".")[1] ?? "";
    const binary = atob(payload.replaceAll("-", "+").replaceAll("_", "/"));
    // `atob` gives one character per byte; the JSON inside is UTF-8.
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const claims = JSON.parse(new TextDecoder().decode(bytes)) as Record<
      string,
      unknown
    >;

    return {
      ...(typeof claims.email === "string" &&
        claims.email && { email: claims.email }),
      ...(typeof claims.exp === "number" && { exp: claims.exp }),
    };
  } catch {
    return {};
  }
}
