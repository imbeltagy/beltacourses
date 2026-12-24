"use client";

import { CheckingSession } from "../../../../components/checking-session";
import { useHydrated } from "../../../../hooks/use-hydrated";
import { ChangePassword } from "./change-password";
import { ResetLink } from "./reset-link";

export function ResetPasswordContent({
  token,
  hasSession,
  isFirstPassword,
}: {
  token: string;
  hasSession: boolean;
  isFirstPassword: boolean;
}) {
  // A link's expiry depends on the browser's clock, so nothing is decided on the server.
  const hydrated = useHydrated();

  if (!hydrated) return <CheckingSession />;
  if (!token) return <ChangePassword />;

  return (
    <ResetLink
      token={token}
      hasSession={hasSession}
      isFirstPassword={isFirstPassword}
    />
  );
}
