"use client";

import { useRouter } from "@repo/frontend/i18n/navigation";
import { withQuery } from "../../../../utils/with-query";

export function useBackToRoleChoice(redirectTo: string | undefined) {
  const router = useRouter();

  return () => router.push(withQuery("/register", { redirect_to: redirectTo }));
}
