"use server";

import { cookies } from "next/headers";
import { Cookies, COOKIES_PREFIX } from "./cookies.constants";

export async function getCookie(name: Cookies): Promise<string | undefined> {
  const store = await cookies();
  return store.get(prefixed(name))?.value;
}

export async function setCookie(
  name: Cookies,
  value: string,
  maxAge: number,
): Promise<void> {
  const store = await cookies();
  store.set(prefixed(name), value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

export async function deleteCookie(name: Cookies): Promise<void> {
  const store = await cookies();
  store.delete(prefixed(name));
}

function prefixed(name: Cookies): string {
  if (!COOKIES_PREFIX) {
    throw new Error("NEXT_PUBLIC_COOKIES_PREFIX is not set.");
  }
  return `${COOKIES_PREFIX}-${name}`;
}
