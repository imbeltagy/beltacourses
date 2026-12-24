"use client";

import { useEffect } from "react";
import { useConfirmEmail } from "../../../../api/hooks/auth/confirm-email-hook";
import { useRefreshSession } from "../../../../api/hooks/auth/refresh-session-hook";
import type { ApiErrorCode } from "../../../../types/api/errors";

type ConfirmEmailState =
  | { status: "confirming" }
  | { status: "confirmed" }
  | { status: "invalid" }
  | { status: "failed"; error: string };

const INVALID_LINK_ERRORS: string[] = [
  "INVALID_CONFIRMATION_TOKEN",
  "VALIDATION_FAILED",
] satisfies ApiErrorCode[];

export function useConfirmEmailLink({
  token,
  hasSession,
}: {
  token: string;
  hasSession: boolean;
}): { state: ConfirmEmailState; retry: () => void } {
  const { mutate: confirmEmail, data: result } = useConfirmEmail();
  const { mutate: refreshSession } = useRefreshSession();
  const isConfirmed = result?.success === true;

  // Not guarded against running twice: the API accepts a repeated token.
  useEffect(() => {
    if (token) confirmEmail({ token });
  }, [token, confirmEmail]);

  useEffect(() => {
    if (isConfirmed && hasSession) refreshSession();
  }, [isConfirmed, hasSession, refreshSession]);

  return { state: resolveState(), retry: () => confirmEmail({ token }) };

  function resolveState(): ConfirmEmailState {
    if (!token) return { status: "invalid" };
    if (!result) return { status: "confirming" };
    if (result.success) return { status: "confirmed" };
    if (INVALID_LINK_ERRORS.includes(result.error)) {
      return { status: "invalid" };
    }

    return { status: "failed", error: result.error };
  }
}
