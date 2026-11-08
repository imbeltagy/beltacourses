import type { ReactNode } from "react";
import { Cookies, getCookie } from "@repo/frontend/utils/cookies";
import { AuthStoreHydrator } from "./components/auth-store-hydrator";

export async function AuthProvider({ children }: { children: ReactNode }) {
  const accessToken = await getCookie(Cookies.ACCESS_TOKEN);

  return (
    <AuthStoreHydrator accessToken={accessToken}>{children}</AuthStoreHydrator>
  );
}
