"use client";

import { InvitationLookup } from "../../../../components/invitation-lookup";
import { LogInToInvitation } from "../../../../components/log-in-to-invitation";
import { RegisterToInvitation } from "./register-to-invitation";
import { SignedInInvitation } from "./signed-in-invitation";

export function InvitationContent({
  token,
  hasSession,
}: {
  token: string;
  hasSession: boolean;
}) {
  return (
    <div className="max-w-full" aria-live="polite">
      <InvitationLookup token={token}>
        {(invitation) => {
          if (hasSession) {
            return <SignedInInvitation token={token} invitation={invitation} />;
          }

          return invitation.has_account ? (
            <LogInToInvitation token={token} invitation={invitation} />
          ) : (
            <RegisterToInvitation token={token} invitation={invitation} />
          );
        }}
      </InvitationLookup>
    </div>
  );
}
