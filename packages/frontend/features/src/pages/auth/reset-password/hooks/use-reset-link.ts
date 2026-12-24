"use client";

import { useState } from "react";
import { useGetCurrentUser } from "../../../../api/hooks/users/get-current-user-hook";
import { errorCode } from "../../../../utils/action-error";
import { decodeResetToken } from "../../../../utils/decode-reset-token";

type ResetLinkState =
  | { status: "invalid"; email: string | undefined }
  | { status: "checking" }
  | { status: "otherAccount"; currentEmail: string; linkEmail: string }
  | { status: "sessionCheckFailed"; error: string }
  | { status: "ready" };

/**
 * Decides what a reset link shows. A broken link wins over a wrong account.
 * When the API cannot say who is signed in, the form stays hidden: submitting it
 * could end another account's session. A dead session is not such a case:
 * ApiClient clears its cookies and reloads, which opens the link signed out.
 */
export function useResetLink({
  token,
  hasSession,
}: {
  token: string;
  hasSession: boolean;
}): { state: ResetLinkState; onRejected: () => void } {
  const [{ email, isExpired }] = useState(() => readLink(token));
  const [isRejected, setIsRejected] = useState(false);
  const isInvalid = !email || isExpired || isRejected;

  // Without a cookie the request can only end in a 401, and ApiClient answers
  // that with a reload: asking anyway would reload this page forever.
  const {
    data: user,
    error: userError,
    isPending,
  } = useGetCurrentUser({
    enabled: hasSession && !isInvalid,
  });

  return {
    state: resolveState(),
    onRejected: () => setIsRejected(true),
  };

  function resolveState(): ResetLinkState {
    if (isInvalid) return { status: "invalid", email };
    if (!hasSession) return { status: "ready" };
    if (isPending) return { status: "checking" };
    if (!user) {
      return {
        status: "sessionCheckFailed",
        error: errorCode(userError) ?? "UNKNOWN",
      };
    }
    if (user.email !== email) {
      return {
        status: "otherAccount",
        currentEmail: user.email,
        linkEmail: email,
      };
    }

    return { status: "ready" };
  }
}

function readLink(token: string) {
  const { email, exp } = decodeResetToken(token);

  return { email, isExpired: !exp || exp * 1000 <= Date.now() };
}
