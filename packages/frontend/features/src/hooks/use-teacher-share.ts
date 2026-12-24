"use client";

import { useQuery } from "@tanstack/react-query";
import { listAcademyMembersAction } from "../api/actions/academies/list-academy-members-action";
import { queryKeys } from "../api/query-keys";
import type { NamedRef } from "../types/api/courses";
import { unwrap } from "../utils/action-error";

/** The share of a course's teacher, when the caller may see it. */
export function useTeacherShare(
  academyId: string | undefined,
  author: NamedRef | null,
) {
  const query = {
    search: author?.name ?? undefined,
    role: "teacher" as const,
    limit: 100,
  };
  const { data } = useQuery({
    queryKey: queryKeys.academies.memberList(academyId ?? "", query),
    queryFn: () => unwrap(listAcademyMembersAction(academyId ?? "", query)),
    enabled: !!academyId && !!author?.name,
  });

  return data?.data.find(({ user }) => user.id === author?.id)?.profit_share;
}
