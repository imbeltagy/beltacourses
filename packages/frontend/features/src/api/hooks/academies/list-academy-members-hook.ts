"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListAcademyMembersQuery } from "../../../types/api/academies";
import { unwrap } from "../../../utils/action-error";
import { listAcademyMembersAction } from "../../actions/academies/list-academy-members-action";
import { queryKeys } from "../../query-keys";

/** The previous page stays on screen while the next one loads. */
export function useListAcademyMembers(
  academyId: string,
  query: ListAcademyMembersQuery,
) {
  return useQuery({
    queryKey: queryKeys.academies.memberList(academyId, query),
    queryFn: () => unwrap(listAcademyMembersAction(academyId, query)),
    placeholderData: keepPreviousData,
  });
}
