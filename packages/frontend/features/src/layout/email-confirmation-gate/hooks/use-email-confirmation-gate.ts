"use client";

import { useEffect } from "react";
import { useAuthStore } from "@repo/frontend/utils/auth-store";
import { useRefreshSession } from "../../../api/hooks/auth/refresh-session-hook";
import { useGetCurrentUser } from "../../../api/hooks/users/get-current-user-hook";
import type { User } from "../../../types/api/users";
import { errorCode } from "../../../utils/action-error";
import {
  isBlockedUntilConfirmed,
  readEmailConfirmationClaims,
  type EmailConfirmationClaims,
} from "../../../utils/email-confirmation";

type GateState =
  | { status: "open" }
  | { status: "checking" }
  | { status: "blocked"; user: User }
  | { status: "checkFailed"; error: string };

/**
 * Decides whether the signed-in user may see the app. The children stay
 * unmounted until that is certain, so their queries do not run.
 */
export function useEmailConfirmationGate(
  /** Used until the auth store has a token: on the server and while hydrating. */
  initialClaims: EmailConfirmationClaims,
): { state: GateState; retry: () => void; isRetrying: boolean } {
  const accessToken = useAuthStore((store) => store.accessToken);
  const claims = accessToken
    ? readEmailConfirmationClaims(accessToken)
    : initialClaims;
  const { data: user, error, refetch, isFetching } = useGetCurrentUser();
  const { mutate: refreshSession, data: refreshResult } = useRefreshSession();
  const isTokenOutdated =
    user?.confirmed === true && !!accessToken && !claims.isConfirmed;

  // Runs once per outdated token: a refresh that does not help changes nothing here.
  useEffect(() => {
    if (isTokenOutdated) refreshSession();
  }, [isTokenOutdated, refreshSession]);

  return {
    state: resolveState(),
    retry: () => void refetch(),
    isRetrying: isFetching,
  };

  function resolveState(): GateState {
    if (user && isBlockedUntilConfirmed(user)) {
      return { status: "blocked", user };
    }
    if (!claims.isBlocked) return { status: "open" };
    if (user) {
      const isRefreshing = isTokenOutdated && !refreshResult;
      return { status: isRefreshing ? "checking" : "open" };
    }

    const code = errorCode(error);
    return code
      ? { status: "checkFailed", error: code }
      : { status: "checking" };
  }
}
