/** Keeps the cookies of two apps on one host apart: cookies ignore the port. */
export const COOKIES_PREFIX = process.env.NEXT_PUBLIC_COOKIES_PREFIX;

export enum Cookies {
  ACCESS_TOKEN = "access-token",
  REFRESH_TOKEN = "refresh-token",
  LOCALE = "locale",
}
