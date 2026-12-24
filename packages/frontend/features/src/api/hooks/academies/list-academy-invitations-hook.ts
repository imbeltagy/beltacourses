"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListAcademyInvitationsQuery } from "../../../types/api/academies";
import { unwrap } from "../../../utils/action-error";
import { listAcademyInvitationsAction } from "../../actions/academies/list-academy-invitations-action";
import { queryKeys } from "../../query-keys";

/** The previous page stays on screen while the next one loads. */
export function useListAcademyInvitations(
  academyId: string,
  query: ListAcademyInvitationsQuery,
) {
  return useQuery({
    queryKey: queryKeys.academies.invitationList(academyId, query),
    queryFn: () => unwrap(listAcademyInvitationsAction(academyId, query)),
    placeholderData: keepPreviousData,
  });
}
