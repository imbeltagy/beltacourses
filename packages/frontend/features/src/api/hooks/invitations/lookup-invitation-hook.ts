"use client";

import { useQuery } from "@tanstack/react-query";
import { unwrap } from "../../../utils/action-error";
import { lookupInvitationAction } from "../../actions/invitations/lookup-invitation-action";
import { queryKeys } from "../../query-keys";

export function useLookupInvitation(token: string) {
  return useQuery({
    queryKey: queryKeys.invitations.lookup(token),
    queryFn: () => unwrap(lookupInvitationAction({ token })),
    enabled: !!token,
    // An answered invitation no longer resolves: a cached copy, or a refetch
    // behind the answer, would show the wrong state.
    gcTime: 0,
    refetchOnReconnect: false,
  });
}
