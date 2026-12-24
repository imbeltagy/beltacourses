"use client";

import { useState } from "react";

/** Per user, so another account signing in on this tab sees its own alert. */
export function useAlertDismissal(userId: string) {
  const storageKey = `email-not-confirmed-alert-dismissed:${userId}`;
  const [isDismissed, setIsDismissed] = useState(
    () => sessionStorage.getItem(storageKey) !== null,
  );

  function dismiss() {
    sessionStorage.setItem(storageKey, "true");
    setIsDismissed(true);
  }

  return { isDismissed, dismiss };
}
