"use client";

import { InvitationLookup } from "../../../../components/invitation-lookup";
import { LogInToInvitation } from "../../../../components/log-in-to-invitation";
import { InvitationRegisterForm } from "./invitation-register-form";

export function RegisterFromInvitation({ token }: { token: string }) {
  return (
    <div className="max-w-full">
      <InvitationLookup token={token}>
        {(invitation) =>
          invitation.has_account ? (
            <LogInToInvitation token={token} invitation={invitation} />
          ) : (
            <InvitationRegisterForm token={token} invitation={invitation} />
          )
        }
      </InvitationLookup>
    </div>
  );
}
