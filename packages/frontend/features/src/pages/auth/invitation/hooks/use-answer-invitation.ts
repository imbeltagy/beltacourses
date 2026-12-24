"use client";

import { useState } from "react";
import { useRefreshSession } from "../../../../api/hooks/auth/refresh-session-hook";
import { useAcceptInvitation } from "../../../../api/hooks/invitations/accept-invitation-hook";
import { useDeclineInvitation } from "../../../../api/hooks/invitations/decline-invitation-hook";
import type { ApiErrorCode } from "../../../../types/api/errors";

export type InvitationAnswer = "accept" | "decline";

export type OpenInvitationState = {
  status: "open";
  pending?: InvitationAnswer;
  failure?: { answer: InvitationAnswer; error: string };
};

type InvitationState =
  | OpenInvitationState
  | { status: "accepted" }
  | { status: "declined" }
  | { status: "invalid" };

const INVALID_INVITATION_TOKEN: ApiErrorCode = "INVALID_INVITATION_TOKEN";

export function useAnswerInvitation(token: string) {
  const { mutateAsync: acceptInvitation } = useAcceptInvitation();
  const { mutateAsync: declineInvitation } = useDeclineInvitation();
  const { mutateAsync: refreshSession } = useRefreshSession();
  const [state, setState] = useState<InvitationState>({ status: "open" });

  async function accept() {
    setState({ status: "open", pending: "accept" });
    const result = await acceptInvitation({ token });

    if (!result.success) {
      setState(failedState("accept", result.error));
      return;
    }

    // The old access token still says the email is not confirmed.
    await refreshSession();
    setState({ status: "accepted" });
  }

  async function decline() {
    setState({ status: "open", pending: "decline" });
    const result = await declineInvitation({ token });

    setState(
      result.success
        ? { status: "declined" }
        : failedState("decline", result.error),
    );
  }

  return { state, accept, decline };
}

function failedState(answer: InvitationAnswer, error: string): InvitationState {
  return error === INVALID_INVITATION_TOKEN
    ? { status: "invalid" }
    : { status: "open", failure: { answer, error } };
}
