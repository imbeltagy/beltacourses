"use client";

import { InvalidInvitation } from "../../../../components/invalid-invitation";
import type { InvitationLookup } from "../../../../types/api/academies";
import type { User } from "../../../../types/api/users";
import { useAnswerInvitation } from "../hooks/use-answer-invitation";
import { InvitationAccepted } from "./invitation-accepted";
import { InvitationDeclined } from "./invitation-declined";
import { OpenInvitation } from "./open-invitation";

export function AnswerInvitation({
  token,
  invitation,
  user,
}: {
  token: string;
  invitation: InvitationLookup;
  user: User;
}) {
  const { state, accept, decline } = useAnswerInvitation(token);

  switch (state.status) {
    case "open":
      return (
        <OpenInvitation
          invitation={invitation}
          user={user}
          state={state}
          onAccept={accept}
          onDecline={decline}
        />
      );
    case "accepted":
      return <InvitationAccepted invitation={invitation} />;
    case "declined":
      return <InvitationDeclined academyName={invitation.academy.name} />;
    case "invalid":
      return <InvalidInvitation />;
  }
}
