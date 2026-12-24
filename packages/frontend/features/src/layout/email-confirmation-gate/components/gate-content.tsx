"use client";

import type { ReactNode } from "react";
import { CheckingSession } from "../../../components/checking-session";
import type { EmailConfirmationClaims } from "../../../utils/email-confirmation";
import { useEmailConfirmationGate } from "../hooks/use-email-confirmation-gate";
import { CheckFailed } from "./check-failed";
import { ConfirmationRequired } from "./confirmation-required";

export function GateContent({
  initialClaims,
  children,
}: {
  initialClaims: EmailConfirmationClaims;
  children: ReactNode;
}) {
  const { state, retry, isRetrying } = useEmailConfirmationGate(initialClaims);

  switch (state.status) {
    case "open":
      return children;
    case "checking":
      return (
        <div className="flex min-h-[100svh] items-center justify-center">
          <CheckingSession />
        </div>
      );
    case "checkFailed":
      return (
        <CheckFailed
          error={state.error}
          retry={retry}
          isRetrying={isRetrying}
        />
      );
    case "blocked":
      return <ConfirmationRequired user={state.user} />;
  }
}
