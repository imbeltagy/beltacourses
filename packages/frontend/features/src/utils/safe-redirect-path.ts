import { isLocale } from "@repo/frontend/i18n/routing";

const APP_ORIGIN = "http://app.invalid";
// Control characters, backslashes and `//` can turn a path into another host.
const UNSAFE = /[\p{Cc}\\]|\/\//u;

/**
 * Reads a `redirect_to` value: a path inside this app, without its locale
 * because the router adds it back. Anything else gives `undefined`.
 */
export function safeRedirectPath(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.startsWith("/")) return undefined;

  const [rawPath = ""] = value.split(/[?#]/);
  if (UNSAFE.test(rawPath)) return undefined;

  try {
    const { origin, pathname, search, hash } = new URL(value, APP_ORIGIN);
    if (origin !== APP_ORIGIN) return undefined;
    if (UNSAFE.test(decodeURIComponent(pathname))) return undefined;

    return `${withoutLocale(pathname)}${search}${hash}`;
  } catch {
    return undefined;
  }
}

function withoutLocale(pathname: string): string {
  const [, first, ...rest] = pathname.split("/");

  return isLocale(first) ? `/${rest.join("/")}` : pathname;
}
