"use client";

import { useListAcademyMembers } from "../api/hooks/academies/list-academy-members-hook";
import type { NamedRef } from "../types/api/courses";

/** The share of a course's teacher, when the caller may see it. */
export function useTeacherShare(
  academyId: string | undefined,
  author: NamedRef | null,
) {
  const { data } = useListAcademyMembers(
    academyId ?? "",
    { search: author?.name ?? undefined, role: "teacher", limit: 100 },
    { enabled: !!academyId && !!author?.name },
  );

  return data?.data.find(({ user }) => user.id === author?.id)?.profit_share;
}
