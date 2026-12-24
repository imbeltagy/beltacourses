"use client";

import { useMutation } from "@tanstack/react-query";
import type { InvitationTokenRequest } from "../../../types/api/academies";
import { declineInvitationAction } from "../../actions/invitations/decline-invitation-action";

/** Resolves to the action's result; a failure is `success: false`, not a throw. */
export function useDeclineInvitation() {
  return useMutation({
    mutationFn: (data: InvitationTokenRequest) => declineInvitationAction(data),
  });
}
